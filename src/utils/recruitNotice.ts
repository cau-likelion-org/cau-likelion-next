import { toDateTimeLabel } from './date';

export type RecruitPhase =
  'BEFORE_APPLY' | 'APPLYING' | 'APPLY_CLOSED' | 'DOCUMENT_ANNOUNCED' | 'FINAL_ANNOUNCED' | 'RESULT_CLOSED';

export interface RecruitSchedule {
  label: string;
  period: string;
}

export interface RecruitFaq {
  id: number;
  question: string;
  answer: string;
}

export interface RecruitInfo {
  generation: number;
  phase: RecruitPhase;
  title: string;
  applyPeriod: string;
  applyButtonLabel: string;
  isApplyOpen: boolean;
  applyEndAt: Date;
  schedules: RecruitSchedule[];
  faqs: RecruitFaq[];
}

export interface RecruitNoticeSource {
  generation: number;
  startDate: string;
  deadLine: string;
  documentResultDate: string;
  interviewStartDate: string;
  interviewEndDate: string;
  finalResultDate: string;
  otDate: string;
  // 최종 결과를 예약하기 전에는 비어 있어 OT 일시를 대신 쓴다
  resultCheckDeadLine?: string | null;
  faqs: RecruitFaq[];
}

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const TIME_ZONE_SUFFIX = /([zZ]|[+-]\d{2}:?\d{2})$/;

// 서버는 시간대 없이 한국 시간(LocalDateTime)으로 내려주므로, 접속한 기기의 시간대와 관계없이 KST로 읽는다
export const parseKstDateTime = (value: string) => new Date(TIME_ZONE_SUFFIX.test(value) ? value : `${value}+09:00`);

const toOpenLabel = (date: Date) => {
  const kst = new Date(date.getTime() + KST_OFFSET_MS);
  const time = `${String(kst.getUTCHours()).padStart(2, '0')}:${String(kst.getUTCMinutes()).padStart(2, '0')}`;
  return `${kst.getUTCMonth() + 1}/${kst.getUTCDate()} ${time}`;
};

const getPhase = (
  now: Date,
  dates: Record<'start' | 'end' | 'documentResult' | 'finalResult' | 'resultClosed', Date>,
) => {
  if (now < dates.start) return 'BEFORE_APPLY';
  if (now <= dates.end) return 'APPLYING';
  if (now < dates.documentResult) return 'APPLY_CLOSED';
  if (now < dates.finalResult) return 'DOCUMENT_ANNOUNCED';
  if (now < dates.resultClosed) return 'FINAL_ANNOUNCED';
  return 'RESULT_CLOSED';
};

export const toRecruitInfo = (source: RecruitNoticeSource, now = new Date()): RecruitInfo => {
  const start = parseKstDateTime(source.startDate);
  const end = parseKstDateTime(source.deadLine);
  const documentResult = parseKstDateTime(source.documentResultDate);
  const finalResult = parseKstDateTime(source.finalResultDate);
  const resultClosed = parseKstDateTime(source.resultCheckDeadLine ?? source.otDate);
  const phase = getPhase(now, { start, end, documentResult, finalResult, resultClosed });
  const applyPeriod = `${toDateTimeLabel(start)} ~ ${toDateTimeLabel(end)}`;

  return {
    generation: source.generation,
    phase,
    title: `멋쟁이사자처럼 중앙대학교 ${source.generation}기 아기사자 모집`,
    applyPeriod: `서류 접수 ${applyPeriod}`,
    applyButtonLabel: `지원하기 (${toOpenLabel(start)} 오픈)`,
    isApplyOpen: phase === 'APPLYING',
    applyEndAt: end,
    schedules: [
      { label: '서류 접수', period: applyPeriod },
      { label: '서류 결과 발표', period: toDateTimeLabel(documentResult) },
      {
        label: '면접',
        period: `${toDateTimeLabel(parseKstDateTime(source.interviewStartDate))} ~ ${toDateTimeLabel(
          parseKstDateTime(source.interviewEndDate),
        )}`,
      },
      { label: '최종 결과 발표', period: toDateTimeLabel(finalResult) },
    ],
    faqs: source.faqs,
  };
};
