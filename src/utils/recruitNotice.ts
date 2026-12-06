import type { RoundNoticeResponse } from 'src/apis/recruitment';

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

// 서류 접수 시작·마감과 기수는 공고가 있으면 항상 있다
export type RecruitNoticeSource = RoundNoticeResponse & { generation: number; startDate: string; deadLine: string };

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const TIME_ZONE_SUFFIX = /([zZ]|[+-]\d{2}:?\d{2})$/;

// 서버는 시간대 없이 한국 시간(LocalDateTime)으로 내려주므로, 접속한 기기의 시간대와 관계없이 KST로 읽는다
export const parseKstDateTime = (value: string) => new Date(TIME_ZONE_SUFFIX.test(value) ? value : `${value}+09:00`);

export const toKstDateString = (date: Date) => new Date(date.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);

const toOpenLabel = (date: Date) => {
  const kst = new Date(date.getTime() + KST_OFFSET_MS);
  const time = `${String(kst.getUTCHours()).padStart(2, '0')}:${String(kst.getUTCMinutes()).padStart(2, '0')}`;
  return `${kst.getUTCMonth() + 1}/${kst.getUTCDate()} ${time}`;
};

const parseOptional = (value: string | null) => (value ? parseKstDateTime(value) : undefined);

interface PhaseDates {
  start: Date;
  end: Date;
  documentResult?: Date;
  finalResult?: Date;
  resultClosed?: Date;
}

// 노출을 꺼서 날짜가 비어 있는 일정은 건너뛴다
const getPhase = (now: Date, { start, end, documentResult, finalResult, resultClosed }: PhaseDates): RecruitPhase => {
  if (now < start) return 'BEFORE_APPLY';
  if (now <= end) return 'APPLYING';
  if (resultClosed && now >= resultClosed) return 'RESULT_CLOSED';
  if (finalResult && now >= finalResult) return 'FINAL_ANNOUNCED';
  if (documentResult && now >= documentResult) return 'DOCUMENT_ANNOUNCED';
  return 'APPLY_CLOSED';
};

export const toRecruitInfo = (source: RecruitNoticeSource, now = new Date()): RecruitInfo => {
  const start = parseKstDateTime(source.startDate);
  const end = parseKstDateTime(source.deadLine);
  const documentResult = parseOptional(source.documentResultDate);
  const interviewStart = parseOptional(source.interviewStartDate);
  const interviewEnd = parseOptional(source.interviewDeadLine);
  const finalResult = parseOptional(source.finalResultAnnounceDate);
  // 최종 결과를 예약하기 전에는 결과 확인 종료일이 비어 있어 OT 일시를 대신 쓴다
  const resultClosed = parseOptional(source.resultCheckDeadLine ?? source.otDate);
  const phase = getPhase(now, { start, end, documentResult, finalResult, resultClosed });
  const applyPeriod = `${toDateTimeLabel(start)} ~ ${toDateTimeLabel(end)}`;

  const schedules: RecruitSchedule[] = [{ label: '서류 접수', period: applyPeriod }];
  if (source.isDocumentResultVisible && documentResult) {
    schedules.push({ label: '서류 결과 발표', period: toDateTimeLabel(documentResult) });
  }
  if (source.isInterviewVisible && interviewStart && interviewEnd) {
    schedules.push({ label: '면접', period: `${toDateTimeLabel(interviewStart)} ~ ${toDateTimeLabel(interviewEnd)}` });
  }
  if (source.isFinalResultVisible && finalResult) {
    schedules.push({ label: '최종 결과 발표', period: toDateTimeLabel(finalResult) });
  }
  const ot = parseOptional(source.otDate);
  if (source.isOtVisible && ot) {
    schedules.push({ label: '오티', period: toDateTimeLabel(ot) });
  }

  return {
    generation: source.generation,
    phase,
    title: `멋쟁이사자처럼 중앙대학교 ${source.generation}기 아기사자 모집`,
    applyPeriod: `서류 접수 ${applyPeriod}`,
    applyButtonLabel: `지원하기 (${toOpenLabel(start)} 오픈)`,
    isApplyOpen: phase === 'APPLYING',
    applyEndAt: end,
    schedules,
    faqs: source.faqs,
  };
};
