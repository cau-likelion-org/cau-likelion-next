import { describe, expect, it } from 'vitest';

import { RoundNoticeResponse } from './recruitment';
import { selectRecruitInfo } from './useRecruitInfo';

const NOTICE: RoundNoticeResponse = {
  roundId: 1,
  roundName: '14기',
  current: true,
  generation: 14,
  startDate: '2027-03-02T10:00:00',
  deadLine: '2027-03-09T23:59:00',
  isDocumentResultVisible: true,
  documentResultDate: '2027-03-12T18:00:00',
  isInterviewVisible: true,
  interviewStartDate: '2027-03-16T10:00:00',
  interviewDeadLine: '2027-03-19T18:00:00',
  isFinalResultVisible: true,
  finalResultAnnounceDate: '2027-03-21T12:00:00',
  resultCheckDeadLine: null,
  isOtVisible: true,
  otDate: '2027-03-25T19:00:00',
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
    expect(selectRecruitInfo({ ...NOTICE, startDate: null })).toBeNull();
    expect(selectRecruitInfo({ ...NOTICE, deadLine: null })).toBeNull();
    expect(selectRecruitInfo({ ...NOTICE, generation: null })).toBeNull();
  });

  it('새 기수 공고 전에 받은 이전 기수 공고는 날짜대로 결과 확인 종료 단계로 보여준다', () => {
    const previous = {
      ...NOTICE,
      current: false,
      startDate: '2020-03-02T10:00:00',
      deadLine: '2020-03-09T23:59:00',
      documentResultDate: '2020-03-12T18:00:00',
      interviewStartDate: '2020-03-16T10:00:00',
      interviewDeadLine: '2020-03-19T18:00:00',
      finalResultAnnounceDate: '2020-03-21T12:00:00',
      otDate: '2020-03-25T19:00:00',
    };

    expect(selectRecruitInfo(previous)?.phase).toBe('RESULT_CLOSED');
  });
});
