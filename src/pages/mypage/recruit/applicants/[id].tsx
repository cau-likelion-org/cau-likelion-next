import { ReactElement } from 'react';
import { useRouter } from 'next/router';
import { useQuery } from '@tanstack/react-query';
import styled from 'styled-components';

import EmptyState from '@common/emptyState/EmptyState';
import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import WebOnlyGate from '@common/pageGate/WebOnlyGate';
import PageLoadingGate from '@common/pageGate/PageLoadingGate';
import ApplicantDetailView from '@mypage/recruit/applicants/ApplicantDetailView';
import { getApplicantDetail, getApplicants } from 'src/apis/recruitmentAdmin';
import useRoleGuard from 'src/apis/useRoleGuard';
import useTokenStore from 'src/store/useTokenStore';
import { getServerErrorCode } from '@utils/index';
import { canDeleteApplication, canManageRecruit } from '@utils/role';

const MyPageRecruitApplicantDetail = () => {
  const router = useRouter();
  const applicantId = Number(router.query.id);

  const tokenState = useTokenStore((state) => state.token);
  const { userProfile, isAuthorized, isUserProfileError } = useRoleGuard(canManageRecruit);

  const detailQuery = useQuery({
    queryKey: ['recruitApplicant', applicantId],
    queryFn: () => getApplicantDetail(applicantId, tokenState),
    enabled: isAuthorized && router.isReady,
    retry: false,
  });
  // 지원서를 내기 전인 지원자는 상세가 없어 목록 항목으로 연락처만 보여준다
  const isNotSubmitted = getServerErrorCode(detailQuery.error) === 'RECRUITMENT_APPLICATION_NOT_FOUND';
  const applicantsQuery = useQuery({
    queryKey: ['recruitApplicants'],
    queryFn: () => getApplicants(tokenState),
    enabled: isNotSubmitted,
  });

  const applicant = detailQuery.data ?? applicantsQuery.data?.find((item) => item.applicantId === applicantId);
  const isLoading = detailQuery.isPending || (isNotSubmitted && applicantsQuery.isPending);

  if (!isAuthorized || isLoading) return <PageLoadingGate isError={isUserProfileError} />;
  if (!applicant) return <NotFound message="지원서를 찾을 수 없습니다." />;
  return (
    <ApplicantDetailView
      key={applicant.applicantId}
      applicant={applicant}
      canDelete={!!userProfile && canDeleteApplication(userProfile.role)}
    />
  );
};

MyPageRecruitApplicantDetail.getLayout = function getLayout(page: ReactElement) {
  return (
    <LayoutFullWidth>
      <WebOnlyGate>{page}</WebOnlyGate>
    </LayoutFullWidth>
  );
};

export default MyPageRecruitApplicantDetail;

const NotFound = styled(EmptyState)`
  padding: 160px 0;
`;
