import { ReactElement } from 'react';
import useLoggedInOnly from 'src/hooks/useLoggedInOnly';
import useToast from 'src/hooks/useToast';
import { INACTIVE_MEMBER_NOTICE_KEY } from '@utils/constant';
import { canCreateAttendance, isAdminRole, isAttendanceTarget } from '@utils/role';
import styled from 'styled-components';
import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import MyPageShell from '@mypage/MyPageShell';
import PageLoadingGate from '@common/pageGate/PageLoadingGate';
import ProfileCard from '@mypage/home/ProfileCard';
import AttendanceCheckCard from '@mypage/home/AttendanceCheckCard';
import AttendanceCreateCard from '@mypage/home/AttendanceCreateCard';
import MyScoreSection from '@mypage/home/MyScoreSection';
import MemberScoreSection from '@mypage/home/MemberScoreSection';
import { media } from '@utils/constant/breakpoint';
import useUserProfile from 'src/apis/useUserProfile';
import useSessionToast from 'src/hooks/useSessionToast';

const MyPage = () => {
  const { data: userProfile, isError: isUserProfileError } = useUserProfile();

  useLoggedInOnly();

  // 활동 전용 메뉴에서 돌려보내진 경우에만 안내 (홈 자체 진입에는 띄우지 않는다)
  const { showToast, toastProps } = useToast();
  useSessionToast(INACTIVE_MEMBER_NOTICE_KEY, () => showToast('negative', '현재 활동 중인 구성원이 아닙니다.'));

  return (
    <>
      <ToastWrapper>
        <Toast {...toastProps} />
      </ToastWrapper>
      {!userProfile ? (
        <PageLoadingGate isError={isUserProfileError} />
      ) : (
        <>
          <CardRow>
            <ProfileCard user={userProfile} />
            {canCreateAttendance(userProfile.role) ? (
              <AttendanceCreateCard />
            ) : (
              <AttendanceCheckCard isTarget={isAttendanceTarget(userProfile.role)} />
            )}
          </CardRow>
          {isAdminRole(userProfile.role) ? (
            <MemberScoreSection userProfile={userProfile} />
          ) : (
            <MyScoreSection userProfile={userProfile} />
          )}
        </>
      )}
    </>
  );
};

MyPage.getLayout = function getLayout(page: ReactElement) {
  return (
    <LayoutFullWidth>
      <MyPageShell active="home">{page}</MyPageShell>
    </LayoutFullWidth>
  );
};

export default MyPage;

const CardRow = styled.div`
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 20px;
  width: 100%;

  ${media.xs} {
    margin-bottom: 8px;
  }

  ${media.lg} {
    flex-direction: row;
    align-items: center;
  }
`;
