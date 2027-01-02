import { describe, expect, it } from 'vitest';

import { RoundNoticeResponse } from './recruitment';
import { selectRecruitInfo } from './useRecruitInfo';

const NOTICE: RoundNoticeResponse = {
  roundId: 1,
  roundName: '14기',
  current: true,
  generation: 14,
  applyStartAt: '2027-03-02T10:00:00',
  applyEndAt: '2027-03-09T23:59:00',
  documentResultVisible: true,
  documentResultAt: '2027-03-12T18:00:00',
  interviewVisible: true,
  interviewStartAt: '2027-03-16T10:00:00',
  interviewEndAt: '2027-03-19T18:00:00',
  finalResultVisible: true,
  finalResultAt: '2027-03-21T12:00:00',
  documentResultPublishAt: null,
  finalResultPublishAt: null,
  resultCheckEndAt: null,
  otVisible: true,
  otAt: '2027-03-25T19:00:00',
  faqs: [],
};

describe('selectRecruitInfo', () => {
  it('기수와 일정을 모집공고 API 값으로 표시한다', () => {
    const info = selectRecruitInfo(NOTICE);

    expect(info?.title).toBe('멋쟁이사자처럼 중앙대학교 14기 아기사자 모집');
    expect(info?.schedules.find(({ label }) => label === '면접')?.period).toBe(
      '2027.03.16(화) 10:00 ~ 2027.03.19(금) 18:00',
    );
    expect(info?.schedules.find(({ label }) => label === '최종 결과 발표')?.period).toBe('2027.03.21(일) 12:00');
  });

  it('공고가 없거나 접수 기간·기수가 비어 있으면 모집이 없는 것으로 본다', () => {
    expect(selectRecruitInfo(null)).toBeNull();
    expect(selectRecruitInfo({ ...NOTICE, applyStartAt: null })).toBeNull();
    expect(selectRecruitInfo({ ...NOTICE, applyEndAt: null })).toBeNull();
    expect(selectRecruitInfo({ ...NOTICE, generation: null })).toBeNull();
  });

  it('새 기수 공고 전에 받은 이전 기수 공고는 날짜대로 결과 확인 종료 단계로 보여준다', () => {
    const previous = {
      ...NOTICE,
      current: false,
      applyStartAt: '2020-03-02T10:00:00',
      applyEndAt: '2020-03-09T23:59:00',
      documentResultAt: '2020-03-12T18:00:00',
      interviewStartAt: '2020-03-16T10:00:00',
      interviewEndAt: '2020-03-19T18:00:00',
      finalResultAt: '2020-03-21T12:00:00',
      otAt: '2020-03-25T19:00:00',
    };

    expect(selectRecruitInfo(previous)?.phase).toBe('RESULT_CLOSED');
  });
});
