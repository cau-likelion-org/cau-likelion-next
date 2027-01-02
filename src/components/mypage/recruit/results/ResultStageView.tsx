import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import styled from 'styled-components';

import Alert from '@common/alert/Alert';
import Button from '@common/button/Button';
import Category from '@common/category/Category';
import EmptyState from '@common/emptyState/EmptyState';
import {
  ApplicationResult,
  ResultStage,
  ResultTemplateType,
  RoundPartHeadCount,
  cancelResultPublish,
  reserveResultPublish,
  saveInterviewSchedule,
  saveApplicantResults,
  saveResultTemplate,
} from 'src/apis/recruitmentAdmin';
import useNotifyDirty from 'src/hooks/useNotifyDirty';
import useTokenStore from 'src/store/useTokenStore';
import { getServerErrorCode, getServerMessage } from '@utils/index';
import { parseKstDateTime, toDateTimeLabel } from '@utils/date';
import { Label, Orange } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

import InterviewInfoSection, { isInterviewInfoFilled } from './InterviewInfoSection';
import ResultInputSection from './ResultInputSection';
import ResultReservationSection, { ReservationInput } from './ResultReservationSection';
import { BorderBox } from './ResultSection';
import ResultTemplateSection from './ResultTemplateSection';
import { InterviewInfo, RESULT_QUERY_KEY, ResultApplicant, ResultData } from './resultData';

type StepKey = 'result' | 'interview' | 'template' | 'reservation';

const STAGE_CONFIG: Record<
  ResultStage,
  { label: string; resultTitle: string; templateKeys: ResultTemplateType[]; lockedTarget: string; steps: StepKey[] }
> = {
  DOCUMENT: {
    label: '서류',
    resultTitle: '결과 입력',
    templateKeys: ['DOCUMENT_PASS', 'DOCUMENT_FAIL'],
    lockedTarget: '결과, 면접 정보, 결과 안내문',
    steps: ['result', 'interview', 'template', 'reservation'],
  },
  FINAL: {
    label: '최종',
    resultTitle: '면접 결과 입력',
    templateKeys: ['FINAL_PASS', 'FINAL_FAIL'],
    lockedTarget: '면접 결과, 결과 안내문',
    steps: ['result', 'template', 'reservation'],
  },
};

const STEP_TITLE: Record<StepKey, string> = {
  result: '결과 입력',
  interview: '면접 정보 입력',
  template: '결과 안내문',
  reservation: '결과 공개 예약',
};

const omitSaved = <T extends object>(pending: T, saved: T): T =>
  Object.fromEntries(Object.entries(pending).filter(([key, value]) => saved[key as keyof T] !== value)) as T;

const toPublishTime = (publishAt: string) => parseKstDateTime(publishAt).getTime();

// setTimeout은 약 24.8일보다 긴 대기를 바로 실행하므로, 그보다 먼 예약은 나눠서 다시 확인한다
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

// 공개 시각이 지나면 이미 공개 처리 중이므로 취소할 수 없다. 화면을 켜 둔 채 그 시각이 되어도 바로 막는다
const CancelReservationButton = ({
  publishAt,
  disabled,
  loading,
  onCancel,
}: {
  publishAt: string;
  disabled: boolean;
  loading: boolean;
  onCancel: () => void;
}) => {
  const [isPublishTimePassed, setIsPublishTimePassed] = useState(() => toPublishTime(publishAt) <= Date.now());
  const [recheckCount, setRecheckCount] = useState(0);

  useEffect(() => {
    if (isPublishTimePassed) return;
    const timer = setTimeout(
      () => {
        if (toPublishTime(publishAt) <= Date.now()) setIsPublishTimePassed(true);
        else setRecheckCount((count) => count + 1);
      },
      Math.min(toPublishTime(publishAt) - Date.now(), MAX_TIMEOUT_MS),
    );
    return () => clearTimeout(timer);
  }, [publishAt, isPublishTimePassed, recheckCount]);

  return (
    <Button size="small" disabled={disabled || isPublishTimePassed} loading={loading} onClick={onCancel}>
      예약 취소
    </Button>
  );
};

const SAVE_FAILED_MESSAGE = '저장하지 못했습니다. 다시 시도해 주세요.';
const INTERVIEW_DELETE_NOTICE = '불합격으로 바꾼 지원자의 면접 정보가 삭제됩니다.';
const RESULT_LOCKED_MESSAGE = '최종 결과 예약을 취소한 후\n수정해 주세요.';

// 같은 결과끼리 묶어 결과마다 한 번씩 저장한다
const groupByResult = (results: Record<number, ApplicationResult>) =>
  Object.entries(results).reduce<Partial<Record<ApplicationResult, number[]>>>((acc, [id, result]) => {
    acc[result] = [...(acc[result] ?? []), Number(id)];
    return acc;
  }, {});

const PUBLISHED_CONFIRM = '이미 공개된 결과입니다.\n저장하면 지원자에게 즉시 반영됩니다.';

export interface ResultStageViewProps {
  stage: ResultStage;
  data: ResultData;
  parts: RoundPartHeadCount[];
  onToast: (message: string) => void;
  onDirtyChange: (isDirty: boolean) => void;
}

const ResultStageView = ({ stage, data, parts, onToast, onDirtyChange }: ResultStageViewProps) => {
  const queryClient = useQueryClient();
  const tokenState = useTokenStore((state) => state.token);
  const config = STAGE_CONFIG[stage];
  const publish = data.publish[stage];
  const isLocked = publish.status === 'RESERVED';
  const isPublished = publish.status === 'PUBLISHED';

  const [activeStep, setActiveStep] = useState<StepKey>('result');
  const [resultPending, setResultPending] = useState<Record<number, ApplicationResult>>({});
  const [changedApplicants, setChangedApplicants] = useState<ReadonlyMap<number, ResultApplicant>>(new Map());
  const [interviewPending, setInterviewPending] = useState<Record<number, InterviewInfo>>({});
  const [selected, setSelected] = useState<ReadonlyMap<number, ResultApplicant>>(new Map());
  const [templatePending, setTemplatePending] = useState<Partial<Record<ResultTemplateType, string>>>({});
  const [confirm, setConfirm] = useState<{ heading: string; body?: string; onConfirm: () => void } | null>(null);
  const [notice, setNotice] = useState('');

  const resultRef = useRef<HTMLElement>(null);
  const interviewRef = useRef<HTMLElement>(null);
  const templateRef = useRef<HTMLElement>(null);
  const reservationRef = useRef<HTMLElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);

  const isDirty =
    Object.keys(resultPending).length > 0 ||
    Object.keys(interviewPending).length > 0 ||
    Object.entries(templatePending).some(([key, value]) => value !== data.templates[key as ResultTemplateType]);

  useNotifyDirty(isDirty, onDirtyChange);

  // 흐리게 막은 화면도 키보드로는 저장할 수 있어 inert로 초점 이동까지 막는다 (React 18 타입에 inert가 없다)
  useEffect(() => {
    stepsRef.current?.toggleAttribute('inert', isLocked);
  }, [isLocked]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: RESULT_QUERY_KEY });
  const afterSave = (message: string) => {
    refresh();
    onToast(message);
  };

  const updateSelected = (update: (applicant: ResultApplicant) => ResultApplicant) =>
    setSelected((prev) => new Map([...prev].map(([id, applicant]) => [id, update(applicant)])));

  const showError = (error: unknown) => setNotice(getServerMessage(error) ?? SAVE_FAILED_MESSAGE);

  const resultMutation = useMutation({
    mutationFn: async (results: Record<number, ApplicationResult>) => {
      for (const [result, applicationIds] of Object.entries(groupByResult(results))) {
        await saveApplicantResults(stage, { applicationIds, result: result as ApplicationResult }, tokenState);
      }
    },
    onError: (error) =>
      getServerErrorCode(error) === 'RECRUITMENT_RESULT_LOCKED' ? setNotice(RESULT_LOCKED_MESSAGE) : showError(error),
    onSuccess: (_, results) => {
      setResultPending((prev) => omitSaved(prev, results));
      const resultKey = stage === 'DOCUMENT' ? 'documentResult' : 'interviewResult';
      updateSelected((applicant) => {
        if (!(applicant.id in results)) return applicant;
        const updated = { ...applicant, [resultKey]: results[applicant.id] };
        return stage === 'DOCUMENT' && results[applicant.id] === 'FAIL'
          ? { ...updated, interview: undefined, interviewResult: undefined }
          : updated;
      });
      if (stage === 'DOCUMENT') {
        setInterviewPending((prev) =>
          Object.fromEntries(Object.entries(prev).filter(([id]) => (results[Number(id)] ?? 'PASS') === 'PASS')),
        );
      }
      afterSave('변경사항이 저장되었습니다.');
      // 공개 후 합격으로 바꾼 지원자는 면접 정보가 저장될 때까지 지원자에게 이전 결과(불합격)가 보인다
      const missingInterview = Object.entries(results).some(
        ([id, result]) => result === 'PASS' && !isInterviewInfoFilled(changedApplicants.get(Number(id))?.interview),
      );
      if (stage === 'DOCUMENT' && isPublished && missingInterview) {
        setNotice('면접 정보를 입력해야\n지원자에게 합격이 보입니다.');
      }
    },
  });
  const interviewMutation = useMutation({
    mutationFn: async (infos: Record<number, InterviewInfo>) => {
      const warnings = new Set<string>();
      for (const [id, { date, time, place }] of Object.entries(infos)) {
        const saved = await saveInterviewSchedule(
          Number(id),
          { fixedInterviewDate: `${date}T${time}:00`, fixedInterviewSpot: place.trim() || undefined },
          tokenState,
        );
        saved.warnings.forEach(({ message }) => warnings.add(message));
      }
      return [...warnings];
    },
    onError: showError,
    onSuccess: async (warnings, infos) => {
      await refresh();
      setInterviewPending((prev) => omitSaved(prev, infos));
      updateSelected((applicant) =>
        applicant.id in infos ? { ...applicant, interview: infos[applicant.id] } : applicant,
      );
      onToast('변경사항이 저장되었습니다.');
      if (warnings.length > 0) setNotice(warnings.join('\n'));
    },
  });
  const templateMutation = useMutation({
    mutationFn: (templates: Partial<Record<ResultTemplateType, string>>) =>
      Promise.all(
        Object.entries(templates).map(([key, text]) => saveResultTemplate(key as ResultTemplateType, text, tokenState)),
      ),
    onError: showError,
    onSuccess: (_, templates) => {
      setTemplatePending((prev) => omitSaved(prev, templates));
      afterSave('결과 안내문이 저장되었습니다.');
    },
  });
  const reserveMutation = useMutation({
    mutationFn: ({ publishAt, resultEndDate }: ReservationInput) =>
      reserveResultPublish(
        stage,
        { publishAt: `${publishAt}:00`, resultCheckEndAt: resultEndDate && `${resultEndDate}T23:59:00` },
        tokenState,
      ),
    onError: showError,
    onSuccess: () => afterSave('결과 공개가 예약되었습니다.'),
  });
  const cancelMutation = useMutation({
    mutationFn: () => cancelResultPublish(stage, tokenState),
    onError: showError,
    onSuccess: () => afterSave('결과 공개 예약이 취소되었습니다.'),
  });

  const documentPublished = data.publish.DOCUMENT.status === 'PUBLISHED';
  if (stage === 'FINAL' && !documentPublished) {
    return <StageEmpty message="면접 전형은 서류 결과 공개 후 입력할 수 있습니다." />;
  }

  const [selectedApplicant] = selected.values();

  const confirmOrRun = (run: () => void, body?: string) =>
    setConfirm({ heading: isPublished ? PUBLISHED_CONFIRM : '변경사항을 저장하시겠습니까?', body, onConfirm: run });

  const saveResults = () => {
    if (isLocked) return;
    const deletesInterview =
      stage === 'DOCUMENT' &&
      Object.entries(resultPending).some(([id, result]) => {
        const applicant = changedApplicants.get(Number(id));
        return result === 'FAIL' && (!!applicant?.interview || !!applicant?.interviewResult);
      });
    confirmOrRun(() => resultMutation.mutate(resultPending), deletesInterview ? INTERVIEW_DELETE_NOTICE : undefined);
  };

  const saveInterviews = () => {
    if (isLocked) return;
    const run = () => interviewMutation.mutate(interviewPending);
    if (isPublished) confirmOrRun(run);
    else run();
  };

  const stepTitle = (step: StepKey) => `${config.steps.indexOf(step) + 1}. ${STEP_TITLE[step]}`;
  const resultTitle = `${config.steps.indexOf('result') + 1}. ${config.resultTitle}`;

  const moveToStep = (step: StepKey) => {
    setActiveStep(step);
    const refs = { result: resultRef, interview: interviewRef, template: templateRef, reservation: reservationRef };
    refs[step].current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <Wrapper>
      {isLocked && publish.publishAt && (
        <Banner>
          <BannerText>
            <BannerTitle>
              {config.label} 결과 공개가 <Accent>{toDateTimeLabel(parseKstDateTime(publish.publishAt))}에 예약</Accent>
              되어 있습니다
            </BannerTitle>
            <BannerDescription>
              {config.lockedTarget}이 잠겨 있으며 예약을 취소하면 수정할 수 있습니다.
            </BannerDescription>
          </BannerText>
          <CancelReservationButton
            key={publish.publishAt}
            publishAt={publish.publishAt}
            disabled={!publish.cancellable}
            loading={cancelMutation.isPending}
            onCancel={() => cancelMutation.mutate()}
          />
        </Banner>
      )}
      <Steps ref={stepsRef} $locked={isLocked} aria-disabled={isLocked}>
        <StepCategory
          variant="accent"
          size="xlarge"
          items={config.steps.map((step) => ({ key: step, label: stepTitle(step) }))}
          activeKey={activeStep}
          onChange={(key) => moveToStep(key as StepKey)}
        />
        <ResultInputSection
          ref={resultRef}
          title={resultTitle}
          stage={stage}
          parts={parts}
          pending={resultPending}
          selected={selected}
          saving={resultMutation.isPending}
          onPendingChange={(pending, changed) => {
            setResultPending(pending);
            setChangedApplicants((prev) => new Map([...prev, ...changed.map((item) => [item.id, item] as const)]));
          }}
          onSelectedChange={setSelected}
          onSave={saveResults}
        />
        {stage === 'DOCUMENT' && (
          <InterviewInfoSection
            ref={interviewRef}
            title={stepTitle('interview')}
            period={data.interviewPeriod}
            pending={interviewPending}
            saving={interviewMutation.isPending}
            onPendingChange={setInterviewPending}
            onSave={saveInterviews}
          />
        )}
        <ResultTemplateSection
          ref={templateRef}
          title={stepTitle('template')}
          templateKeys={config.templateKeys}
          templates={data.templates}
          savedTemplates={data.savedTemplates}
          pending={templatePending}
          previewApplicant={
            selectedApplicant && { name: selectedApplicant.name, interview: selectedApplicant.interview }
          }
          saving={templateMutation.isPending}
          onPendingChange={setTemplatePending}
          onSave={() => !isLocked && templateMutation.mutate(templatePending)}
        />
        <ResultReservationSection
          ref={reservationRef}
          title={stepTitle('reservation')}
          stageLabel={config.label}
          conditions={publish.conditions}
          publish={publish}
          recruitEndDate={data.recruitEndDate}
          needsResultEndDate={stage === 'FINAL'}
          saving={reserveMutation.isPending}
          onReserve={(input: ReservationInput) => reserveMutation.mutate(input)}
        />
      </Steps>
      {confirm && (
        <Alert
          heading={confirm.heading}
          body={confirm.body}
          onDimmerClick={() => setConfirm(null)}
          actions={[
            { label: '취소', variant: 'assistive', onClick: () => setConfirm(null) },
            {
              label: '저장',
              variant: 'primary',
              onClick: () => {
                confirm.onConfirm();
                setConfirm(null);
              },
            },
          ]}
        />
      )}
      {notice && (
        <Alert
          heading={notice}
          onDimmerClick={() => setNotice('')}
          actions={[{ label: '확인', variant: 'primary', onClick: () => setNotice('') }]}
        />
      )}
    </Wrapper>
  );
};

export default ResultStageView;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 38px;
`;

const StageEmpty = styled(EmptyState)`
  padding: 120px 0;
`;

const Banner = styled(BorderBox)`
  flex-direction: row;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
`;

const BannerText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const BannerTitle = styled.p`
  margin: 0;
  color: ${Label.strong};
  ${typographyCss(Typography.headline1.bold)}
`;

const Accent = styled.span`
  color: ${Orange.o500};
`;

const BannerDescription = styled.p`
  margin: 0;
  color: ${Label.alternative};
  ${typographyCss(Typography.body1Normal.medium)}
`;

const Steps = styled.div<{ $locked: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 38px;
  ${(props) => props.$locked && 'opacity: 0.43; pointer-events: none; user-select: none;'}
`;

const StepCategory = styled(Category)`
  gap: 10px;
`;
