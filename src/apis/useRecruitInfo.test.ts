import { describe, expect, it } from 'vitest';

import { RoundNoticeResponse } from './recruitment';
import { selectRecruitInfo } from './useRecruitInfo';

const NOTICE: RoundNoticeResponse = {
  roundId: 1,
  startDate: '2027-03-02T10:00:00',
  deadLine: '2027-03-09T23:59:00',
  documentResultDate: '2027-03-12T18:00:00',
  interviewStartDate: '2027-03-16T10:00:00',
  interviewDeadLine: '2027-03-19T18:00:00',
  otDate: '2027-03-25T19:00:00',
  faqs: [],
};

describe('selectRecruitInfo', () => {
  it('면접 일정을 모집공고 API 값으로 표시한다', () => {
    const interview = selectRecruitInfo(NOTICE)?.schedules.find((schedule) => schedule.label.includes('면접'));

    expect(interview?.period).toBe('2027.03.16(화) 10:00 ~ 2027.03.19(금) 18:00');
  });

  it('공고가 없거나 일정이 하나라도 비어 있으면 진행 중인 모집이 없는 것으로 본다', () => {
    expect(selectRecruitInfo(null)).toBeNull();
    expect(selectRecruitInfo({ ...NOTICE, interviewStartDate: null })).toBeNull();
    expect(selectRecruitInfo({ ...NOTICE, interviewDeadLine: null })).toBeNull();
  });
});
