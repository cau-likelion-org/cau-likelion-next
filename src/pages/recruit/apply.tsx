import { ReactElement, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { useQuery } from '@tanstack/react-query';
import styled from 'styled-components';

import Alert from '@common/alert/Alert';
import LeaveConfirmAlert from '@common/alert/LeaveConfirmAlert';
import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import ApplyComplete from '@recruit/apply/ApplyComplete';
import ApplyNoticeModal from '@recruit/apply/ApplyNoticeModal';
import ApplyStepHeader, { ApplyStep } from '@recruit/apply/ApplyStepHeader';
import BasicInfoStep from '@recruit/apply/BasicInfoStep';
import IdentityStep from '@recruit/apply/IdentityStep';
import PartQuestionStep from '@recruit/apply/PartQuestionStep';
import useApplyDraftAutosave from '@recruit/apply/useApplyDraftAutosave';
import { decodeJwtExpiry } from 'src/apis/authAxios';
import { ApplicantProfile, ApplicationBasicRequest } from 'src/apis/recruitment';
import useRecruitInfo from 'src/apis/useRecruitInfo';
import useLeaveGuard from 'src/hooks/useLeaveGuard';
import useApplicantSessionStore from 'src/store/useApplicantSessionStore';
import {
  ApplyAnswersDraft,
  ApplyDraft,
  ApplyBasicDraft,
  clearApplyDraft,
  deriveDraftKey,
  isEmptyApplyAnswers,
  isEmptyApplyDraft,
  loadApplyDraft,
  isLateSubmitOpen,
} from '@utils/applyDraft';
import { media } from '@utils/constant/breakpoint';

const MAX_TIMEOUT_MS = 2 ** 31 - 1;

const RecruitApply = () => {
  const isRestored = useApplicantSessionStore((state) => state.isRestored);
  const restoreSession = useApplicantSessionStore((state) => state.restoreSession);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  return isRestored ? <ApplyContent /> : null;
};

const ApplyContent = () => {
  const router = useRouter();
  const { data: recruit, isPending: isRecruitPending } = useRecruitInfo();
  const session = useApplicantSessionStore((state) => state.session);
  // 접수 기간에 로그인했다면 지각 제출 마감 전까지는 새로고침해도 이어 쓴다
  const [isEntryAllowed, setIsEntryAllowed] = useState<boolean | null>(null);
  if (isEntryAllowed === null && !isRecruitPending) {
    setIsEntryAllowed(!!recruit && (recruit.isApplyOpen || (!!session && isLateSubmitOpen(recruit.applyEndAt))));
  }
  const setSession = useApplicantSessionStore((state) => state.setSession);
  const clearSession = useApplicantSessionStore((state) => state.clearSession);
  // 지원 내역 확인에서 작성 중인 계정으로 로그인하고 들어오면 1단계부터 이어 쓴다
  const [step, setStep] = useState<ApplyStep>(session ? 'basic' : 'identity');
  const [applicant, setApplicant] = useState<ApplicantProfile | null>(session?.profile ?? null);
  const [basicDraft, setBasicDraft] = useState<{ values: ApplyBasicDraft; hasPortalImage: boolean } | null>(null);
  const [answersDraft, setAnswersDraft] = useState<{ answers: ApplyAnswersDraft; hasFiles: boolean } | null>(null);
  // 불러온 2단계 답변은 2단계에 들어가기 전까지 여기에 두고, 파트를 바꾸면 버린다
  const [restoredAnswers, setRestoredAnswers] = useState<ApplyAnswersDraft | null>(null);
  const [isFileNoticeDismissed, setIsFileNoticeDismissed] = useState(false);
  const [part, setPart] = useState('');
  const [basicRequest, setBasicRequest] = useState<ApplicationBasicRequest>();
  // 1단계로 돌아가도 2단계 답변이 남아 있도록 한 번 들어간 2단계는 화면에서 숨기기만 한다
  const [hasVisitedPart, setHasVisitedPart] = useState(false);
  const [isPartDirty, setIsPartDirty] = useState(false);
  const [isPrevConfirmOpen, setIsPrevConfirmOpen] = useState(false);
  // 파트를 바꾸면 2단계를 새로 그려 답변을 초기화한다
  const [partResetKey, setPartResetKey] = useState(0);
  const [submittedAt, setSubmittedAt] = useState<Date | null>(null);

  const draftQuery = useQuery({
    queryKey: ['applyDraft', session?.profile.email],
    queryFn: async () => (session ? loadApplyDraft(session.profile.email, session.draftKey) : null),
    enabled: !!session,
    // 브라우저 저장소만 읽으므로 오프라인이어도 멈추지 않게 한다
    networkMode: 'always',
    staleTime: Infinity,
    gcTime: 0,
  });
  const isDraftChosen = useApplicantSessionStore((state) => state.isDraftChosen);
  const chooseDraft = useApplicantSessionStore((state) => state.chooseDraft);
  // 같은 로그인 중에 사이트 안에서 다녀오면 묻지 않고 이어서 보여준다
  const [draftChoice, setDraftChoice] = useState<'load' | 'new' | null>(isDraftChosen ? 'load' : null);
  const isDraftChoicePending = !!draftQuery.data && !draftChoice;
  const restoredDraft = draftChoice === 'load' ? draftQuery.data : null;
  const selectDraft = (choice: 'load' | 'new') => {
    chooseDraft();
    setDraftChoice(choice);
  };

  useEffect(() => {
    if (draftQuery.isSuccess && !draftQuery.data) chooseDraft();
  }, [draftQuery.isSuccess, draftQuery.data, chooseDraft]);

  const [syncedDraft, setSyncedDraft] = useState(restoredDraft);
  if (restoredDraft !== syncedDraft) {
    setSyncedDraft(restoredDraft);
    setRestoredAnswers(restoredDraft?.answers ?? null);
  }

  const changeBasicDraft = useCallback(
    (values: ApplyBasicDraft, hasPortalImage: boolean) => setBasicDraft({ values, hasPortalImage }),
    [],
  );
  const changeAnswersDraft = useCallback(
    (answers: ApplyAnswersDraft, hasFiles: boolean) => setAnswersDraft({ answers, hasFiles }),
    [],
  );

  const currentDraft = useMemo<ApplyDraft | null>(
    () =>
      basicDraft && {
        basic: basicDraft.values,
        answers: answersDraft?.answers ?? restoredAnswers ?? { texts: {}, choices: {} },
        hasFiles: basicDraft.hasPortalImage || !!answersDraft?.hasFiles,
      },
    [basicDraft, answersDraft, restoredAnswers],
  );
  const { isConfirmOpen, confirmLeave, cancelLeave, allowLeave } = useLeaveGuard(
    !!currentDraft && !submittedAt && (currentDraft.hasFiles || !isEmptyApplyDraft(currentDraft)),
  );

  const { isSaveFailed, dismissSaveFailed, stopAndClear } = useApplyDraftAutosave({
    session,
    draft: currentDraft,
    applyEndAt: recruit?.applyEndAt,
    isPaused: !!submittedAt || isDraftChoicePending,
  });

  const isExpired = useApplicantSessionStore((state) => state.isExpired);
  const expireSession = useApplicantSessionStore((state) => state.expireSession);

  useEffect(() => {
    if (!session || submittedAt) return;
    const expiresAt = decodeJwtExpiry(session.accessToken);
    const delay = expiresAt === null ? null : expiresAt - Date.now();
    // setTimeout은 약 24.8일을 넘기면 바로 실행되므로 그보다 긴 토큰은 401로만 알아챈다
    if (delay === null || delay > MAX_TIMEOUT_MS) return;
    const timer = setTimeout(expireSession, Math.max(0, delay));
    return () => clearTimeout(timer);
  }, [session, submittedAt, expireSession]);

  // 작성하던 내용은 브라우저에 남아 있어, 다시 로그인하면 불러올 수 있다
  const goToLogin = async () => {
    allowLeave();
    await router.replace('/recruit/history');
    clearSession();
  };

  const leaveAfterClosed = () => {
    allowLeave();
    router.replace({ pathname: '/recruit', query: { applyClosed: 'true' } });
  };

  // 지원서 작성은 접수 기간 중 [지원하기]로만 들어올 수 있다
  useEffect(() => {
    if (isEntryAllowed !== false) return;
    const isClosed = !!recruit && Date.now() > recruit.applyEndAt.getTime();
    router.replace({ pathname: '/recruit', query: isClosed ? { applyClosed: 'true' } : undefined });
  }, [isEntryAllowed, recruit, router]);

  const goToStep = (nextStep: ApplyStep) => {
    setStep(nextStep);
    window.scrollTo(0, 0);
  };

  if (!isEntryAllowed || !recruit || (session && draftQuery.isPending)) return null;

  if (submittedAt) {
    return (
      <CompleteWrapper>
        <ApplyComplete generation={recruit.generation} submittedAt={submittedAt} part={part} />
      </CompleteWrapper>
    );
  }

  return (
    <Wrapper>
      <Content>
        <ApplyStepHeader step={step} part={part} />
        {step === 'identity' && (
          <IdentityStep
            onComplete={async (profile, password, accessToken) => {
              await clearApplyDraft(profile.email);
              setSession({ profile, accessToken, draftKey: await deriveDraftKey(profile.email, password) });
              setApplicant(profile);
              goToStep('basic');
            }}
          />
        )}
        {applicant && session && (
          <div hidden={step !== 'basic'}>
            <BasicInfoStep
              key={restoredDraft ? 'restored' : 'empty'}
              applicant={applicant}
              accessToken={session.accessToken}
              hasPartAnswers={hasVisitedPart ? isPartDirty : !!restoredAnswers && !isEmptyApplyAnswers(restoredAnswers)}
              initialValues={restoredDraft?.basic}
              onPartReset={() => {
                setRestoredAnswers(null);
                setPartResetKey((prev) => prev + 1);
              }}
              onValuesChange={changeBasicDraft}
              onNext={(selectedPart, request) => {
                setPart(selectedPart);
                setBasicRequest(request);
                setHasVisitedPart(true);
                goToStep('part');
              }}
            />
          </div>
        )}
        {hasVisitedPart && basicRequest && session && (
          <div hidden={step !== 'part'}>
            <PartQuestionStep
              key={partResetKey}
              roundPartId={basicRequest.roundPartId}
              basicRequest={basicRequest}
              accessToken={session.accessToken}
              applyEndAt={recruit.applyEndAt}
              initialAnswers={restoredAnswers ?? undefined}
              onPrev={() => (isPartDirty ? setIsPrevConfirmOpen(true) : goToStep('basic'))}
              onDirtyChange={setIsPartDirty}
              onAnswersChange={changeAnswersDraft}
              onApplyClosed={leaveAfterClosed}
              onSubmitted={(date) => {
                if (applicant) stopAndClear(applicant.email);
                clearSession();
                setSubmittedAt(date);
                window.scrollTo(0, 0);
              }}
            />
          </div>
        )}
      </Content>
      <ToastWrapper>
        <Toast
          variant="positive"
          text={'이전에 작성하던 지원서를 불러왔습니다.\n첨부 파일은 다시 업로드해 주세요.'}
          show={!!restoredDraft?.hasFiles && !isFileNoticeDismissed}
          onHidden={() => setIsFileNoticeDismissed(true)}
        />
        <Toast
          variant="negative"
          text={'브라우저 임시 저장에 실패했습니다.\n저장 공간을 확인해 주세요.'}
          show={isSaveFailed}
          onHidden={dismissSaveFailed}
        />
      </ToastWrapper>
      {isDraftChoicePending && session && (
        <ApplyNoticeModal
          title="작성 중인 지원서가 있습니다."
          description={'이전에 작성하던 지원서가 있습니다.\n이어서 작성하시겠습니까?'}
          cancelLabel="새로 작성하기"
          confirmLabel="불러오기"
          onCancel={async () => {
            await clearApplyDraft(session.profile.email);
            selectDraft('new');
          }}
          onConfirm={() => selectDraft('load')}
          onClose={() => {}}
        />
      )}
      {isConfirmOpen && (
        <LeaveConfirmAlert
          heading="페이지를 나가시겠어요?"
          body="작성한 내용은 저장되지 않을 수 있습니다."
          onCancel={cancelLeave}
          onConfirm={confirmLeave}
        />
      )}
      {isPrevConfirmOpen && (
        <LeaveConfirmAlert
          heading="페이지를 나가시겠어요?"
          body="작성한 내용은 저장되지 않을 수 있습니다."
          onCancel={() => setIsPrevConfirmOpen(false)}
          onConfirm={() => {
            setIsPrevConfirmOpen(false);
            goToStep('basic');
          }}
        />
      )}
      {isExpired && (
        <Alert
          heading="로그인 유효 시간이 만료되었습니다."
          body="다시 로그인하면 작성하던 내용을 불러와 이어서 작성할 수 있습니다."
          actions={[{ label: '확인', variant: 'primary', onClick: goToLogin }]}
        />
      )}
    </Wrapper>
  );
};

RecruitApply.getLayout = function getLayout(page: ReactElement) {
  return <LayoutFullWidth>{page}</LayoutFullWidth>;
};

export default RecruitApply;

const Wrapper = styled.div`
  display: flex;
  justify-content: center;
  width: 100%;
  padding: 80px 20px 68px;

  ${media.xs} {
    padding-top: 44px;
    padding-bottom: 0;
  }
`;

const CompleteWrapper = styled(Wrapper)`
  padding-top: 0;
  padding-bottom: 20px;

  ${media.xs} {
    padding-top: 0;
    padding-bottom: 0;
  }
`;

const Content = styled.div`
  display: flex;
  flex-direction: column;
  gap: 52px;
  width: 100%;
  max-width: 520px;
`;
