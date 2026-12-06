import type { InterviewTimeSettingResponse } from 'src/apis/recruitmentAdmin';

export const TEMPLATE_VARIABLES = {
  name: '{이름}',
  interviewAt: '{면접 일시}',
  interviewPlace: '{면접 대기 장소}',
} as const;

export interface TemplateValues {
  name: string;
  interviewAt?: string;
  interviewPlace?: string;
}

export const fillResultTemplate = (template: string, values: TemplateValues) =>
  template
    .split(TEMPLATE_VARIABLES.name)
    .join(values.name)
    .split(TEMPLATE_VARIABLES.interviewAt)
    .join(values.interviewAt ?? '')
    .split(TEMPLATE_VARIABLES.interviewPlace)
    .join(values.interviewPlace ?? '');

export const MINUTES_PER_HOUR = 60;

export interface InterviewPeriod {
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  unitMinutes: number;
}

// 면접 가능 시간 설정 API 값을 화면 단위(HH:mm, 분)로 바꾼다. 설정 전이면 빈 값이다
export const toInterviewPeriod = (setting: InterviewTimeSettingResponse): InterviewPeriod => ({
  startDate: setting.ableStartDate ?? '',
  endDate: setting.ableEndDate ?? '',
  startTime: setting.ableStartTime?.slice(0, 5) ?? '',
  endTime: setting.ableEndTime?.slice(0, 5) ?? '',
  unitMinutes: (setting.timeUnit ?? 1) * MINUTES_PER_HOUR,
});

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

export const INTERVIEW_WARNING = {
  notSelected: '지원자가 선택하지 않은 시간입니다',
  outOfPeriod: '면접 기간 밖의 일시입니다',
  duplicated: (count: number) => `같은 일시에 ${count}명이 배정되었습니다`,
};

export const getInterviewWarnings = ({
  date,
  time,
  selectedSlots,
  period,
  sameTimeCount,
}: {
  date: string;
  time: string;
  selectedSlots?: string[];
  period: InterviewPeriod | null;
  sameTimeCount: number;
}) => {
  if (!date || !time) return [];
  const minutes = toMinutes(time);
  const warnings: string[] = [];

  // 지원자 가능 시간이나 면접 기간을 모르면 그 경고는 건너뛴다
  if (selectedSlots && period) {
    const isSelected = selectedSlots.some((slot) => {
      const [slotDate, slotTime] = slot.split('T');
      const start = toMinutes(slotTime);
      const end = Math.min(start + period.unitMinutes, toMinutes(period.endTime));
      return slotDate === date && minutes >= start && minutes < end;
    });
    if (!isSelected) warnings.push(INTERVIEW_WARNING.notSelected);
  }

  if (period) {
    const isInPeriod =
      date >= period.startDate &&
      date <= period.endDate &&
      minutes >= toMinutes(period.startTime) &&
      minutes < toMinutes(period.endTime);
    if (!isInPeriod) warnings.push(INTERVIEW_WARNING.outOfPeriod);
  }

  if (sameTimeCount > 1) warnings.push(INTERVIEW_WARNING.duplicated(sameTimeCount));
  return warnings;
};

// 'YYYY-MM-DD' 문자열끼리 비교한다
export const isWithinMonths = (date: string, baseDate: string, months: number) => {
  const [year, month, day] = baseDate.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  const limit = new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))).toISOString().slice(0, 10);
  return date <= limit;
};
