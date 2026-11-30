import { useQuery } from '@tanstack/react-query';

import { RECRUIT_NOTICE_PENDING_MOCK } from '@recruit/mock';
import { toRecruitInfo } from '@utils/recruitNotice';

import { RoundNoticeResponse, getCurrentRoundNotice } from './recruitment';

const RECRUIT_NOTICE_QUERY_KEY = ['recruitNotice'];

export const selectRecruitInfo = (notice: RoundNoticeResponse | null) => {
  if (
    !notice?.startDate ||
    !notice.deadLine ||
    !notice.documentResultDate ||
    !notice.interviewStartDate ||
    !notice.interviewDeadLine ||
    !notice.otDate
  )
    return null;
  return toRecruitInfo({
    ...RECRUIT_NOTICE_PENDING_MOCK,
    startDate: notice.startDate,
    deadLine: notice.deadLine,
    documentResultDate: notice.documentResultDate,
    interviewStartDate: notice.interviewStartDate,
    interviewEndDate: notice.interviewDeadLine,
    otDate: notice.otDate,
    resultCheckDeadLine: notice.resultCheckDeadLine,
    faqs: notice.faqs,
  });
};

const useRecruitInfo = () =>
  useQuery({ queryKey: RECRUIT_NOTICE_QUERY_KEY, queryFn: getCurrentRoundNotice, select: selectRecruitInfo });

export default useRecruitInfo;
