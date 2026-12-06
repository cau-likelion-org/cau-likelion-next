import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import styled from 'styled-components';

import Button from '@common/button/Button';
import ContentBadge from '@common/badge/ContentBadge';
import DateTimeInput from '@common/dateTimeInput/DateTimeInput';
import EmptyState from '@common/emptyState/EmptyState';
import LinearLoading from '@common/loading/LinearLoading';
import LoadingArea from '@common/loading/LoadingArea';
import Switch from '@common/switch/Switch';
import FaqCardList, { isFaqItemInvalid } from '@mypage/FaqCardList';
import { RoundNoticeResponse, getCurrentRoundNotice } from 'src/apis/recruitment';
import {
  RoundNoticeDateKey,
  RoundNoticeRequest,
  RoundNoticeVisibilityKey,
  createRoundNotice,
  updateRoundNotice,
} from 'src/apis/recruitmentAdmin';
import { RECRUIT_NOTICE_QUERY_KEY } from 'src/apis/useRecruitInfo';
import useNotifyDirtyChange from 'src/hooks/useNotifyDirtyChange';
import useRequiredFieldsSave from 'src/hooks/useRequiredFieldsSave';
import useTokenStore from 'src/store/useTokenStore';
import { REQUIRED_FIELD_MESSAGE } from '@utils/constant';
import { toKstDateString } from '@utils/date';
import { parseKstDateTime } from '@utils/recruitNotice';
import { BackgroundWhite, Black, Label, Line } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

import { EMPTY_NOTICE_SETTING, RecruitNoticeSetting, RecruitScheduleField, RecruitScheduleItem } from './noticeSetting';
import RecruitInfoBox, { InfoText } from './RecruitInfoBox';

const NOTICE_QUERY_KEY = ['recruitNotice'];

// 화면의 일정 칸과 모집공고 API 필드의 대응
const DATE_KEYS: Record<string, Record<string, RoundNoticeDateKey>> = {
  document: { start: 'startDate', end: 'deadLine' },
  documentResult: { at: 'documentResultDate' },
  interview: { start: 'interviewStartDate', end: 'interviewDeadLine' },
  finalResult: { at: 'finalResultAnnounceDate' },
  orientation: { at: 'otDate' },
};

const VISIBILITY_KEYS: Record<string, RoundNoticeVisibilityKey> = {
  documentResult: 'isDocumentResultVisible',
  interview: 'isInterviewVisible',
  finalResult: 'isFinalResultVisible',
  orientation: 'isOtVisible',
};

const toNoticeSetting = (notice: RoundNoticeResponse | null): RecruitNoticeSetting => ({
  schedules: EMPTY_NOTICE_SETTING.schedules.map((schedule) => {
    const visibilityKey = VISIBILITY_KEYS[schedule.key];
    return {
      ...schedule,
      isVisible: notice?.startDate && visibilityKey ? notice[visibilityKey] : schedule.isVisible,
      fields: schedule.fields.map((field) => {
        const dateKey = DATE_KEYS[schedule.key]?.[field.key];
        const value = dateKey && notice?.[dateKey];
        return value ? { ...field, date: value.slice(0, 10), time: value.slice(11, 19) } : field;
      }),
    };
  }),
  faqs: notice?.faqs.length
    ? notice.faqs.map(({ id, question, answer }) => ({ id: String(id), question, answer }))
    : EMPTY_NOTICE_SETTING.faqs,
});

const toTimeWithSeconds = (time: string) => (time.length === 5 ? `${time}:00` : time);

const toNoticeRequest = (values: RecruitNoticeSetting): RoundNoticeRequest => {
  const dates: Partial<Record<RoundNoticeDateKey, string>> = {};
  const visibility = {} as Record<RoundNoticeVisibilityKey, boolean>;
  values.schedules.forEach((schedule) => {
    const visibilityKey = VISIBILITY_KEYS[schedule.key];
    if (visibilityKey) visibility[visibilityKey] = schedule.isVisible;
    schedule.fields.forEach((field) => {
      const dateKey = DATE_KEYS[schedule.key]?.[field.key];
      if (dateKey && field.date && field.time) dates[dateKey] = `${field.date}T${toTimeWithSeconds(field.time)}`;
    });
  });
  // 서류 접수는 항상 노출·필수라 저장 전 검증에서 비어 있지 않음이 보장된다
  const { startDate = '', deadLine = '', ...optionalDates } = dates;
  return {
    startDate,
    deadLine,
    ...optionalDates,
    ...visibility,
    faqs: values.faqs.map(({ question, answer }) => ({ question, answer })),
  };
};

export interface NoticeSettingSectionProps {
  onSaved: (isUpdate: boolean) => void;
  onSaveFailed: () => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

interface NoticeSettingFormProps extends NoticeSettingSectionProps {
  notice: RoundNoticeResponse | null;
}

const toDateTime = (field?: RecruitScheduleField) =>
  field?.date && field.time ? parseKstDateTime(`${field.date}T${field.time}`) : null;

const isPastField = (field: RecruitScheduleField) => {
  const dateTime = field.disallowPast ? toDateTime(field) : null;
  return !!dateTime && dateTime < new Date();
};

// 시작/마감이 짝으로 있는 일정은 마감 일시가 시작 일시보다 뒤여야 한다
const isEndBeforeStart = (schedule: RecruitScheduleItem, field: RecruitScheduleField) => {
  if (field.key !== 'end') return false;
  const start = toDateTime(schedule.fields.find((item) => item.key === 'start'));
  const end = toDateTime(field);
  return !!start && !!end && end <= start;
};

const isScheduleFilled = (schedule: RecruitScheduleItem) =>
  (!!VISIBILITY_KEYS[schedule.key] && !schedule.isVisible) ||
  schedule.fields.every(
    (field) => field.date !== '' && field.time !== '' && !isPastField(field) && !isEndBeforeStart(schedule, field),
  );

const isNoticeFilled = (notice: RecruitNoticeSetting) =>
  notice.schedules.every(isScheduleFilled) && notice.faqs.length > 0 && !notice.faqs.some(isFaqItemInvalid);

const NoticeSettingForm = ({ notice, onSaved, onSaveFailed, onDirtyChange }: NoticeSettingFormProps) => {
  const tokenState = useTokenStore((state) => state.token);
  const queryClient = useQueryClient();
  const [initialValues] = useState(() => toNoticeSetting(notice));
  const [values, setValues] = useState(initialValues);
  const [savedValues, setSavedValues] = useState(initialValues);
  // 저장된 공고가 있으면 읽기 전용으로 시작하고, [수정]을 눌러야 편집할 수 있다
  const [hasSaved, setHasSaved] = useState(!!notice?.startDate);
  const [isEditing, setIsEditing] = useState(!hasSaved);
  const isDirty = JSON.stringify(values) !== JSON.stringify(savedValues);

  useNotifyDirtyChange(isDirty, onDirtyChange);
  const today = toKstDateString(new Date());

  const isFilled = isNoticeFilled(values);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const { showErrors, validate, hideErrors } = useRequiredFieldsSave(wrapperRef);

  const saveMutation = useMutation({
    mutationFn: (nextValues: RecruitNoticeSetting) =>
      hasSaved && notice
        ? updateRoundNotice(notice.roundId, toNoticeRequest(nextValues), tokenState)
        : createRoundNotice(toNoticeRequest(nextValues), tokenState),
    onSuccess: (_, nextValues) => {
      queryClient.invalidateQueries({ queryKey: NOTICE_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: RECRUIT_NOTICE_QUERY_KEY });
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

  const handleCancel = () => {
    hideErrors();
    setValues(savedValues);
    setIsEditing(false);
  };

  const updateSchedule = (key: string, patch: Partial<RecruitScheduleItem>) => {
    setValues((prev) => ({
      ...prev,
      schedules: prev.schedules.map((schedule) => (schedule.key === key ? { ...schedule, ...patch } : schedule)),
    }));
  };

  const updateField = (schedule: RecruitScheduleItem, fieldKey: string, patch: Partial<RecruitScheduleField>) => {
    updateSchedule(schedule.key, {
      fields: schedule.fields.map((field) => (field.key === fieldKey ? { ...field, ...patch } : field)),
    });
  };

  return (
    <Wrapper ref={wrapperRef}>
      <RecruitInfoBox title="인재상, 커리큘럼, 연간일정 수정">
        <InfoText>인재상, 커리큘럼, 연간일정은</InfoText>
        <InfoBadge text="관리자 →  랜딩, 소개페이지" color="accent" size="medium" />
        <InfoText>에서 수정할 수 있습니다.</InfoText>
      </RecruitInfoBox>
      <Group>
        <SectionTitle>모집 일정</SectionTitle>
        {values.schedules.map((schedule) => (
          <Card key={schedule.key}>
            <CardTitle>{schedule.title}</CardTitle>
            <FieldGroup>
              {schedule.fields.map((field) => {
                const isPast = isPastField(field);
                const isBeforeStart = isEndBeforeStart(schedule, field);
                const isDateMissing = showErrors && schedule.isVisible && field.date === '';
                const isTimeMissing = showErrors && schedule.isVisible && field.time === '';
                const startDate = schedule.fields.find((item) => item.key === 'start')?.date;
                return (
                  <Field key={field.key}>
                    <FieldLabel>{field.label}</FieldLabel>
                    <InputRow>
                      <DateTimeInput
                        aria-label={`${schedule.title} ${field.label} 날짜`}
                        value={field.date}
                        readOnly={!isEditing}
                        min={field.disallowPast ? today : field.key === 'end' ? startDate || undefined : undefined}
                        status={isPast || isBeforeStart || isDateMissing ? 'negative' : 'normal'}
                        description={
                          isPast
                            ? `${field.label}는 현재 이후로 설정해 주세요.`
                            : isBeforeStart
                              ? '마감 일시는 시작 일시 이후로 설정해 주세요.'
                              : isDateMissing || isTimeMissing
                                ? REQUIRED_FIELD_MESSAGE
                                : field.caption
                        }
                        onChange={(date) => updateField(schedule, field.key, { date })}
                      />
                      <DateTimeInput
                        type="time"
                        step={1}
                        aria-label={`${schedule.title} ${field.label} 시간`}
                        placeholder="00:00:00"
                        value={field.time}
                        readOnly={!isEditing}
                        status={isPast || isBeforeStart || isTimeMissing ? 'negative' : 'normal'}
                        onChange={(time) => updateField(schedule, field.key, { time })}
                      />
                    </InputRow>
                  </Field>
                );
              })}
            </FieldGroup>
            {VISIBILITY_KEYS[schedule.key] && (
              <VisibilityRow>
                <FieldLabel>항목 노출 여부</FieldLabel>
                <Switch
                  aria-label={`${schedule.title} 항목 노출 여부`}
                  checked={schedule.isVisible}
                  disabled={!isEditing}
                  onChange={(isVisible) => updateSchedule(schedule.key, { isVisible })}
                />
              </VisibilityRow>
            )}
          </Card>
        ))}
      </Group>
      <Group>
        <SectionTitle>FAQ</SectionTitle>
        <FaqCardList
          items={values.faqs}
          onChange={(faqs) => setValues((prev) => ({ ...prev, faqs }))}
          showErrors={showErrors}
          disabled={!isEditing}
          minItems={1}
          reorderable={hasSaved}
        />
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
          <Button variant="outlined" onClick={() => setIsEditing(true)}>
            수정
          </Button>
        )}
      </Actions>
    </Wrapper>
  );
};

const NoticeSettingSection = (props: NoticeSettingSectionProps) => {
  const { data, isPending, isError } = useQuery({ queryKey: NOTICE_QUERY_KEY, queryFn: getCurrentRoundNotice });

  if (isPending) {
    return (
      <LoadingArea minHeight={300}>
        <LinearLoading />
      </LoadingArea>
    );
  }
  if (isError) return <EmptyState variant="error" />;
  return <NoticeSettingForm notice={data} {...props} />;
};

export default NoticeSettingSection;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 42px;
  width: 100%;
  padding: 38px 14px;
`;

const InfoBadge = styled(ContentBadge)`
  span {
    white-space: pre;
  }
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

const CardTitle = styled.h3`
  margin: 0;
  color: ${Black.b900};
  ${typographyCss(Typography.heading2.bold)}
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

const InputRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
`;

const VisibilityRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  width: 100%;
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 20px;
  width: 100%;
`;
