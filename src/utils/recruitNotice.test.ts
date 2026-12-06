import { describe, expect, it } from 'vitest';

import { RecruitNoticeSource, parseKstDateTime, toKstDateString, toRecruitInfo } from './recruitNotice';

const source: RecruitNoticeSource = {
  roundId: 1,
  roundName: '14기',
  current: true,
  generation: 14,
  startDate: '2027-03-02T10:00:00',
  deadLine: '2027-03-09T23:59:00',
  isDocumentResultVisible: true,
  documentResultDate: '2027-03-13T12:00:00',
  isInterviewVisible: true,
  interviewStartDate: '2027-03-16T10:00:00',
  interviewDeadLine: '2027-03-19T18:00:00',
  isFinalResultVisible: true,
  finalResultAnnounceDate: '2027-03-21T12:00:00',
  resultCheckDeadLine: null,
  isOtVisible: true,
  otDate: '2027-03-27T14:00:00',
  faqs: [{ id: 1, question: '질문', answer: '답변', displayOrder: 1 }],
};

const kst = (value: string) => new Date(`${value}+09:00`);

describe('parseKstDateTime', () => {
  it('시간대가 없는 값은 한국 시간으로 읽는다', () => {
    expect(parseKstDateTime('2027-03-02T10:00:00').toISOString()).toBe('2027-03-02T01:00:00.000Z');
  });

  it('시간대가 있는 값은 그대로 읽는다', () => {
    expect(parseKstDateTime('2027-03-02T10:00:00Z').toISOString()).toBe('2027-03-02T10:00:00.000Z');
  });
});

describe('toKstDateString', () => {
  it('기기 시간대와 관계없이 한국 날짜를 돌려준다', () => {
    expect(toKstDateString(new Date('2027-03-08T14:59:00Z'))).toBe('2027-03-08');
    expect(toKstDateString(new Date('2027-03-08T15:00:00Z'))).toBe('2027-03-09');
  });
});

describe('toRecruitInfo', () => {
  it('기수로 제목을 만들고 일정을 한국 시간으로 표시한다', () => {
    const info = toRecruitInfo(source, kst('2027-03-01T00:00:00'));
    expect(info.title).toBe('멋쟁이사자처럼 중앙대학교 14기 아기사자 모집');
    expect(info.applyPeriod).toBe('서류 접수 2027.03.02(화) 10:00 ~ 2027.03.09(화) 23:59');
    expect(info.applyButtonLabel).toBe('지원하기 (3/2 10:00 오픈)');
    expect(info.schedules).toEqual([
      { label: '서류 접수', period: '2027.03.02(화) 10:00 ~ 2027.03.09(화) 23:59' },
      { label: '서류 결과 발표', period: '2027.03.13(토) 12:00' },
      { label: '면접', period: '2027.03.16(화) 10:00 ~ 2027.03.19(금) 18:00' },
      { label: '최종 결과 발표', period: '2027.03.21(일) 12:00' },
      { label: '오티', period: '2027.03.27(토) 14:00' },
    ]);
  });

  it.each([
    ['2027-03-02T09:59:59', 'BEFORE_APPLY'],
    ['2027-03-02T10:00:00', 'APPLYING'],
    ['2027-03-09T23:59:00', 'APPLYING'],
    ['2027-03-09T23:59:01', 'APPLY_CLOSED'],
    ['2027-03-13T12:00:00', 'DOCUMENT_ANNOUNCED'],
    ['2027-03-21T12:00:00', 'FINAL_ANNOUNCED'],
    ['2027-03-27T14:00:00', 'RESULT_CLOSED'],
  ])('%s에는 %s 단계다', (now, phase) => {
    expect(toRecruitInfo(source, kst(now)).phase).toBe(phase);
  });

  it('결과 확인 종료일이 지나면 결과 확인을 닫고, 종료일이 없으면 OT 일시를 기준으로 삼는다', () => {
    const withDeadline = { ...source, resultCheckDeadLine: '2027-03-24T23:59:00' };

    expect(toRecruitInfo(withDeadline, kst('2027-03-24T12:00:00')).phase).toBe('FINAL_ANNOUNCED');
    expect(toRecruitInfo(withDeadline, kst('2027-03-25T00:00:00')).phase).toBe('RESULT_CLOSED');
    expect(toRecruitInfo(source, kst('2027-03-25T00:00:00')).phase).toBe('FINAL_ANNOUNCED');
    expect(toRecruitInfo(source, kst('2027-03-27T14:00:00')).phase).toBe('RESULT_CLOSED');
  });

  it('노출을 끈 일정은 일정 목록에서 뺀다', () => {
    const hidden = { ...source, isDocumentResultVisible: false, isInterviewVisible: false, isOtVisible: false };

    expect(toRecruitInfo(hidden, kst('2027-03-01T00:00:00')).schedules.map(({ label }) => label)).toEqual([
      '서류 접수',
      '최종 결과 발표',
    ]);
  });

  it('날짜가 비어 있는 일정은 단계 계산에서 건너뛴다', () => {
    const withoutDates = { ...source, isDocumentResultVisible: false, documentResultDate: null, otDate: null };

    expect(toRecruitInfo(withoutDates, kst('2027-03-15T00:00:00')).phase).toBe('APPLY_CLOSED');
    expect(toRecruitInfo(withoutDates, kst('2027-03-21T12:00:00')).phase).toBe('FINAL_ANNOUNCED');
    expect(toRecruitInfo(withoutDates, kst('2027-12-31T00:00:00')).phase).toBe('FINAL_ANNOUNCED');
  });

  it('접수 기간에만 지원할 수 있다', () => {
    expect(toRecruitInfo(source, kst('2027-03-05T00:00:00')).isApplyOpen).toBe(true);
    expect(toRecruitInfo(source, kst('2027-03-10T00:00:00')).isApplyOpen).toBe(false);
  });
});
