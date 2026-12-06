import useTokenStore from 'src/store/useTokenStore';

// 저장된 토큰을 불러오기 전에는 로그인 여부를 알 수 없으므로 로그아웃 상태로 본다
const useIsLoggedIn = () => useTokenStore((state) => state.hasHydrated && !!state.token.access);

export default useIsLoggedIn;
