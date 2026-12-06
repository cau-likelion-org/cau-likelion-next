import useRoleGuard from 'src/apis/useRoleGuard';
import { isAdminRole } from '@utils/role';

// 운영진(STAFF/PRESIDENT/ADMIN) 전용 화면 가드.
// 아기사자·어른사자가 URL로 직접 들어오면 과제 목록으로 돌려보낸다.
// 실제 권한 통제는 서버 몫이고, 이건 권한 없는 화면이 뜨는 것을 막는 용도다.
const useStaffOnly = () => {
  const { userProfile, isAuthorized } = useRoleGuard(isAdminRole, { forbiddenPath: '/mypage/assignment' });

  return { userProfile, isStaff: isAuthorized };
};

export default useStaffOnly;
