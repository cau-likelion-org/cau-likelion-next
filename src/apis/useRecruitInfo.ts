import { useRouter } from 'next/router';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { RECRUIT_NOTICE_PENDING_MOCK } from '@recruit/mock';
import useRecruitModalStore from 'src/store/useRecruitModalStore';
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
    faqs: notice.faqs,
  });
};

const useRecruitInfo = () =>
  useQuery({ queryKey: RECRUIT_NOTICE_QUERY_KEY, queryFn: getCurrentRoundNotice, select: selectRecruitInfo });

// GNB [지원하기]: 진행 중인 모집이 있으면 지원하기 페이지로, 없으면 사전 알림 신청 안내를 띄운다
export const useRecruitMenuClick = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const openClosedAlert = useRecruitModalStore((state) => state.openClosedAlert);

  return async () => {
    const notice = await queryClient
      .fetchQuery({ queryKey: RECRUIT_NOTICE_QUERY_KEY, queryFn: getCurrentRoundNotice })
      .catch(() => null);
    if (selectRecruitInfo(notice)) router.push('/recruit');
    else openClosedAlert();
  };
};

export default useRecruitInfo;
