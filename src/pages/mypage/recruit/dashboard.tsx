import { ReactElement } from 'react';

import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import WebOnlyGate from '@common/pageGate/WebOnlyGate';
import PageLoadingGate from '@common/pageGate/PageLoadingGate';
import MyPageShell from '@mypage/MyPageShell';
import RecruitDashboardSection from '@mypage/recruit/dashboard/RecruitDashboardSection';
import useRoleGuard from 'src/apis/useRoleGuard';
import { canManageRecruit } from '@utils/role';

const MyPageRecruitDashboard = () => {
  const { isAuthorized, isUserProfileError } = useRoleGuard(canManageRecruit);

  if (!isAuthorized) return <PageLoadingGate isError={isUserProfileError} />;

  return <RecruitDashboardSection />;
};

MyPageRecruitDashboard.getLayout = function getLayout(page: ReactElement) {
  return (
    <LayoutFullWidth>
      <MyPageShell active="recruit-dashboard">
        <WebOnlyGate>{page}</WebOnlyGate>
      </MyPageShell>
    </LayoutFullWidth>
  );
};

export default MyPageRecruitDashboard;
