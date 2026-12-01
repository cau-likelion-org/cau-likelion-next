import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import styled from 'styled-components';

import Button from '@common/button/Button';
import ListboxSelect from '@common/select/ListboxSelect';
import DateTimeInput from '@common/dateTimeInput/DateTimeInput';
import EmptyState from '@common/emptyState/EmptyState';
import LinearLoading from '@common/loading/LinearLoading';
import LoadingArea from '@common/loading/LoadingArea';
import InterviewTimeGrid from '@common/interviewTimeGrid/InterviewTimeGrid';
import { IcLineHorizontal } from '@assets/svg';
import {
  InterviewTimeSettingResponse,
  getInterviewTimeSetting,
  saveInterviewTimeSetting,
} from 'src/apis/recruitmentAdmin';
import useNotifyDirtyChange from 'src/hooks/useNotifyDirtyChange';
import useRequiredFieldsSave from 'src/hooks/useRequiredFieldsSave';
import useTokenStore from 'src/store/useTokenStore';
import { toSlotGridEndTime } from '@utils/interviewTimes';
import { REQUIRED_FIELD_MESSAGE } from '@utils/constant';
import { BackgroundWhite, Black, Label, Line, Orange } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

import { RecruitInterviewSetting } from '../mock';
import RecruitInfoBox, { InfoText } from './RecruitInfoBox';

const FIXED_QUESTIONS = [
  { label: '이름', inputType: '0단계 입력 (수정불가)' },
  { label: '전화번호', inputType: '0단계 입력 (수정불가)' },
  { label: '이메일', inputType: '0단계 입력 (수정불가)' },
  { label: '학번', inputType: '텍스트 (숫자 8자리)' },
  { label: '학과', inputType: '텍스트' },
  { label: '학년', inputType: '드롭다운 (1학년 / 2학년 / 3학년 / 4학년 / 5학년 이상)(3월 기준)' },
  { label: '이수 학기', inputType: '숫자' },
  { label: '학적', inputType: '드롭다운 (재학 / 휴학 / 졸업 유예)(3월 기준)' },
  { label: '포탈 내정보수정 캡쳐', inputType: '이미지 (JPG·JPEG·PNG)(5MB 이하)' },
  { label: '지원 경로', inputType: '드롭다운  (멋사 중앙대 홈페이지 / 인스타그램 / 에브리타임 / 지인 추천 / 기타)' },
  { label: '지원 파트', inputType: '드롭다운 (모집 기수에 연결된 파트)' },
  { label: '면접 가능 시간', inputType: "클릭 선택(하단 '지원자 화면 미리보기' 참고)" },
];

const UNIT_OPTIONS = [
  { label: '1시간', minutes: 60 },
  { label: '2시간', minutes: 120 },
  { label: '3시간', minutes: 180 },
];

const SETTING_QUERY_KEY = ['interviewTimeSetting'];
const MINUTES_PER_HOUR = 60;

const toInterviewSetting = (setting: InterviewTimeSettingResponse): RecruitInterviewSetting => ({
  startDate: setting.ableStartDate ?? '',
  endDate: setting.ableEndDate ?? '',
  startTime: setting.ableStartTime?.slice(0, 5) ?? '',
  endTime: setting.ableEndTime?.slice(0, 5) ?? '',
  unitMinutes: (setting.timeUnit ?? 1) * MINUTES_PER_HOUR,
});

export interface FirstStepQuestionSectionProps {
  onSaved: (isUpdate: boolean) => void;
  onSaveFailed: () => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

interface FirstStepQuestionFormProps extends FirstStepQuestionSectionProps {
  setting: InterviewTimeSettingResponse;
}

const FirstStepQuestionForm = ({ setting, onSaved, onSaveFailed, onDirtyChange }: FirstStepQuestionFormProps) => {
  const tokenState = useTokenStore((state) => state.token);
  const queryClient = useQueryClient();
  const [initialValues] = useState(() => toInterviewSetting(setting));
  const [values, setValues] = useState(initialValues);
  const [savedValues, setSavedValues] = useState(initialValues);
  // 저장된 값이 있으면 읽기 전용으로 시작하고, [수정]을 눌러야 편집할 수 있다
  const [hasSaved, setHasSaved] = useState(initialValues.startDate !== '');
  const [isEditing, setIsEditing] = useState(!hasSaved);
  useNotifyDirtyChange(JSON.stringify(values) !== JSON.stringify(savedValues), onDirtyChange);

  const update = (patch: Partial<RecruitInterviewSetting>) => setValues((prev) => ({ ...prev, ...patch }));

  const unitLabel = UNIT_OPTIONS.find((option) => option.minutes === values.unitMinutes)?.label ?? '';
  const unitLabels = UNIT_OPTIONS.map((option) => option.label);
  const isDateRangeInvalid = !!values.startDate && !!values.endDate && values.endDate < values.startDate;
  const isTimeRangeInvalid = !!values.startTime && !!values.endTime && values.endTime <= values.startTime;
  const isFilled =
    !!values.startDate &&
    !!values.endDate &&
    !!values.startTime &&
    !!values.endTime &&
    !isDateRangeInvalid &&
    !isTimeRangeInvalid;

  const sectionRef = useRef<HTMLDivElement>(null);
  const { showErrors, validate, hideErrors } = useRequiredFieldsSave(sectionRef);

  const saveMutation = useMutation({
    mutationFn: (nextValues: RecruitInterviewSetting) =>
      saveInterviewTimeSetting(
        {
          ableStartDate: nextValues.startDate,
          ableEndDate: nextValues.endDate,
          ableStartTime: nextValues.startTime,
          ableEndTime: nextValues.endTime,
          timeUnit: nextValues.unitMinutes / MINUTES_PER_HOUR,
        },
        tokenState,
      ),
    onSuccess: (_, nextValues) => {
      queryClient.invalidateQueries({ queryKey: SETTING_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['interviewTimes'] });
      setSavedValues(nextValues);
      setHasSaved(true);
      setIsEditing(false);
      onSaved(hasSaved);
    },
    onError: onSaveFailed,
  });

  const requestSave = () => {
    if (!validate(!isFilled)) return;
    saveMutation.mutate(values);
  };

  // 비어 있는 칸은 [저장]을 누른 뒤부터 표시하고, 범위 오류는 입력하는 즉시 표시한다
  const missing = (value: string) => (showErrors && !value ? REQUIRED_FIELD_MESSAGE : undefined);
  const startDateError = missing(values.startDate);
  const endDateError = missing(values.endDate);
  const startTimeError = missing(values.startTime);
  const endTimeError = missing(values.endTime);

  const handleCancel = () => {
    hideErrors();
    setValues(savedValues);
    setIsEditing(false);
  };

  return (
    <Wrapper ref={sectionRef}>
      <RecruitInfoBox title="1단계 문항은 고정 문항입니다">
        <InfoText>
          면접 가능 시간 설정만 변경할 수 있습니다. <Emphasis>접수 시작 일시부터는 수정할 수 없습니다.</Emphasis>
        </InfoText>
      </RecruitInfoBox>
      <Group>
        <SectionTitle>고정 문항</SectionTitle>
        <QuestionTable>
          <QuestionHeader>
            <HeaderCell>문항</HeaderCell>
            <HeaderCell>입력 방식</HeaderCell>
          </QuestionHeader>
          {FIXED_QUESTIONS.map((question, index) => (
            <QuestionRow key={question.label} $divider={index !== 0}>
              <QuestionLabel>{question.label}</QuestionLabel>
              <QuestionInputType>{question.inputType}</QuestionInputType>
            </QuestionRow>
          ))}
        </QuestionTable>
      </Group>
      <Group>
        <SectionTitle>면접 시간 설정</SectionTitle>
        <Card>
          <FieldGroup>
            <Field>
              <FieldLabel>면접 기간</FieldLabel>
              <RangeRow>
                <DateTimeInput
                  aria-label="면접 시작일"
                  readOnly={!isEditing}
                  value={values.startDate}
                  status={isDateRangeInvalid || startDateError ? 'negative' : 'normal'}
                  description={isDateRangeInvalid ? '종료일은 시작일 이후로 설정해 주세요.' : startDateError}
                  onChange={(startDate) => update({ startDate })}
                />
                <RangeIcon />
                <DateTimeInput
                  aria-label="면접 종료일"
                  readOnly={!isEditing}
                  value={values.endDate}
                  status={isDateRangeInvalid || endDateError ? 'negative' : 'normal'}
                  description={isDateRangeInvalid ? undefined : endDateError}
                  min={values.startDate}
                  onChange={(endDate) => update({ endDate })}
                />
              </RangeRow>
            </Field>
            <Field>
              <FieldLabel>면접 시각</FieldLabel>
              <RangeRow>
                <DateTimeInput
                  type="time"
                  aria-label="면접 시작 시각"
                  readOnly={!isEditing}
                  value={values.startTime}
                  status={isTimeRangeInvalid || startTimeError ? 'negative' : 'normal'}
                  description={isTimeRangeInvalid ? '종료 시각은 시작 시각 이후로 설정해 주세요.' : startTimeError}
                  onChange={(startTime) => update({ startTime })}
                />
                <RangeIcon />
                <DateTimeInput
                  type="time"
                  aria-label="면접 종료 시각"
                  readOnly={!isEditing}
                  value={values.endTime}
                  status={isTimeRangeInvalid || endTimeError ? 'negative' : 'normal'}
                  description={isTimeRangeInvalid ? undefined : endTimeError}
                  onChange={(endTime) => update({ endTime })}
                />
              </RangeRow>
            </Field>
          </FieldGroup>
          <ListboxSelect
            heading="선택 단위"
            ariaLabel="선택 단위"
            value={unitLabel}
            options={unitLabels}
            readOnly={!isEditing}
            onChange={(label) =>
              update({ unitMinutes: UNIT_OPTIONS.find((option) => option.label === label)!.minutes })
            }
          />
        </Card>
        <Preview>
          <PreviewTitle>지원자 화면 미리보기</PreviewTitle>
          <InterviewTimeGrid
            schedule={{ ...values, endTime: toSlotGridEndTime(values.startTime, values.endTime, values.unitMinutes) }}
          />
        </Preview>
      </Group>
      <Actions>
        {isEditing ? (
          <>
            {hasSaved && (
              <Button color="assistive" onClick={handleCancel}>
                취소
              </Button>
            )}
            <Button disabled={!hasSaved && !isFilled} loading={saveMutation.isPending} onClick={requestSave}>
              저장
            </Button>
          </>
        ) : (
          <Button variant="outlined" disabled={!setting.editable} onClick={() => setIsEditing(true)}>
            수정
          </Button>
        )}
      </Actions>
    </Wrapper>
  );
};

const FirstStepQuestionSection = (props: FirstStepQuestionSectionProps) => {
  const tokenState = useTokenStore((state) => state.token);
  const { data, isPending, isError } = useQuery({
    queryKey: SETTING_QUERY_KEY,
    queryFn: () => getInterviewTimeSetting(tokenState),
  });

  if (isPending) {
    return (
      <LoadingArea minHeight={300}>
        <LinearLoading />
      </LoadingArea>
    );
  }
  if (isError) return <EmptyState variant="error" />;
  return <FirstStepQuestionForm setting={data} {...props} />;
};

export default FirstStepQuestionSection;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 42px;
  width: 100%;
  padding: 38px 14px;
`;

const Emphasis = styled.span`
  color: ${Orange.o500};
`;

const Group = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 100%;
`;

const SectionTitle = styled.h2`
  margin: 0;
  color: ${Black.b900};
  ${typographyCss(Typography.title3.bold)}
`;

const QuestionTable = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
`;

const QuestionHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
  height: 26px;
`;

const HeaderCell = styled.p`
  margin: 0;
  color: ${Label.assistive};
  ${typographyCss(Typography.headline1.medium)}

  &:first-child {
    flex-shrink: 0;
    width: 160px;
  }
`;

const QuestionRow = styled.div<{ $divider: boolean }>`
  position: relative;
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 4px 0;

  ${(props) =>
    props.$divider &&
    `
    margin-top: 12px;

    &::before {
      content: '';
      position: absolute;
      top: -12.5px;
      left: 0;
      right: 0;
      height: 1px;
      background-color: ${Line.normal};
    }
  `}
`;

const QuestionLabel = styled.p`
  flex-shrink: 0;
  width: 160px;
  margin: 0;
  color: ${Label.strong};
  white-space: nowrap;
  ${typographyCss(Typography.headline1.bold)}
`;

const QuestionInputType = styled.p`
  margin: 0;
  color: ${Label.alternative};
  white-space: pre-wrap;
  ${typographyCss(Typography.headline2.medium)}
`;

const Card = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  padding: 20px;
  border-radius: 14px;
  box-shadow: inset 0 0 0 1px ${Line.subtle};
  background-color: ${BackgroundWhite.secondary};
`;

const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
`;

const FieldLabel = styled.p`
  margin: 0;
  color: ${Label.neutral};
  ${typographyCss(Typography.label1Normal.bold)}
`;

const RangeRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
`;

// 입력 박스(48px) 세로 가운데에 맞춘다
const RangeIcon = styled(IcLineHorizontal)`
  flex-shrink: 0;
  margin-top: 12px;
  width: 24px;
  height: 24px;
  color: ${Label.assistive};
`;

const Preview = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
`;

const PreviewTitle = styled.h3`
  margin: 0;
  color: ${Black.b900};
  ${typographyCss(Typography.heading2.bold)}
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 20px;
  width: 100%;
`;
