import { useQuery } from '@tanstack/react-query';

import { toRecruitInfo } from '@utils/recruitNotice';

import { RoundNoticeResponse, getLatestRoundNotice } from './recruitment';

// 백오피스는 같은 공고를 rounds/current로 받으므로 캐시가 섞이지 않게 키를 따로 쓴다
export const RECRUIT_NOTICE_QUERY_KEY = ['recruitLatestNotice'];

export const selectRecruitInfo = (notice: RoundNoticeResponse | null) => {
  if (!notice?.applyStartAt || !notice.applyEndAt || notice.generation === null) return null;
  return toRecruitInfo({
    ...notice,
    applyStartAt: notice.applyStartAt,
    applyEndAt: notice.applyEndAt,
    generation: notice.generation,
  });
};

const useRecruitInfo = () =>
  useQuery({ queryKey: RECRUIT_NOTICE_QUERY_KEY, queryFn: getLatestRoundNotice, select: selectRecruitInfo });

export default useRecruitInfo;
