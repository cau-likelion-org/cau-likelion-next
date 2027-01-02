import { describe, expect, it } from 'vitest';

import { RecruitNoticeSource, toRecruitInfo } from './recruitNotice';

const source: RecruitNoticeSource = {
  roundId: 1,
  roundName: '14기',
  current: true,
  generation: 14,
  applyStartAt: '2027-03-02T10:00:00',
  applyEndAt: '2027-03-09T23:59:00',
  documentResultVisible: true,
  documentResultAt: '2027-03-13T12:00:00',
  interviewVisible: true,
  interviewStartAt: '2027-03-16T10:00:00',
  interviewEndAt: '2027-03-19T18:00:00',
  finalResultVisible: true,
  finalResultAt: '2027-03-21T12:00:00',
  documentResultPublishAt: '2027-03-13T12:00:00',
  finalResultPublishAt: '2027-03-21T12:00:00',
  resultCheckEndAt: null,
  otVisible: true,
  otAt: '2027-03-27T14:00:00',
  faqs: [{ id: 1, question: '질문', answer: '답변', displayOrder: 1 }],
};

const kst = (value: string) => new Date(`${value}+09:00`);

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
    const withDeadline = { ...source, resultCheckEndAt: '2027-03-24T23:59:00' };

    expect(toRecruitInfo(withDeadline, kst('2027-03-24T12:00:00')).phase).toBe('FINAL_ANNOUNCED');
    expect(toRecruitInfo(withDeadline, kst('2027-03-25T00:00:00')).phase).toBe('RESULT_CLOSED');
    expect(toRecruitInfo(source, kst('2027-03-25T00:00:00')).phase).toBe('FINAL_ANNOUNCED');
    expect(toRecruitInfo(source, kst('2027-03-27T14:00:00')).phase).toBe('RESULT_CLOSED');
  });

  it('노출을 끈 일정은 일정 목록에서 뺀다', () => {
    const hidden = { ...source, documentResultVisible: false, interviewVisible: false, otVisible: false };

    expect(toRecruitInfo(hidden, kst('2027-03-01T00:00:00')).schedules.map(({ label }) => label)).toEqual([
      '서류 접수',
      '최종 결과 발표',
    ]);
  });

  it('발표 완료는 공고 일정의 발표일이 아니라 결과 공개 시각을 따른다', () => {
    const delayed = { ...source, documentResultPublishAt: '2027-03-13T18:00:00', finalResultPublishAt: null };

    expect(toRecruitInfo(delayed, kst('2027-03-13T12:00:00')).phase).toBe('APPLY_CLOSED');
    expect(toRecruitInfo(delayed, kst('2027-03-13T18:00:00')).phase).toBe('DOCUMENT_ANNOUNCED');
    expect(toRecruitInfo(delayed, kst('2027-03-21T12:00:00')).phase).toBe('DOCUMENT_ANNOUNCED');
  });

  it('결과 공개 전이면 발표일이 지나도 접수 마감으로 둔다', () => {
    const unpublished = { ...source, documentResultPublishAt: null, finalResultPublishAt: null };

    expect(toRecruitInfo(unpublished, kst('2027-03-22T00:00:00')).phase).toBe('APPLY_CLOSED');
  });

  it('날짜가 비어 있는 일정은 단계 계산에서 건너뛴다', () => {
    const withoutDates = { ...source, documentResultPublishAt: null, otAt: null };

    expect(toRecruitInfo(withoutDates, kst('2027-03-15T00:00:00')).phase).toBe('APPLY_CLOSED');
    expect(toRecruitInfo(withoutDates, kst('2027-03-21T12:00:00')).phase).toBe('FINAL_ANNOUNCED');
    expect(toRecruitInfo(withoutDates, kst('2027-12-31T00:00:00')).phase).toBe('FINAL_ANNOUNCED');
  });

  it('접수 기간에만 지원할 수 있다', () => {
    expect(toRecruitInfo(source, kst('2027-03-05T00:00:00')).isApplyOpen).toBe(true);
    expect(toRecruitInfo(source, kst('2027-03-10T00:00:00')).isApplyOpen).toBe(false);
  });
});
