// @vitest-environment jsdom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import useTokenStore from 'src/store/useTokenStore';
import useIsLoggedIn from './useIsLoggedIn';

describe('useIsLoggedIn', () => {
  afterEach(cleanup);

  it('토큰을 불러왔고 access 토큰이 있으면 로그인 상태다', () => {
    useTokenStore.setState({ token: { access: 'access', refresh: 'refresh' }, hasHydrated: true });

    expect(renderHook(() => useIsLoggedIn()).result.current).toBe(true);
  });

  it('access 토큰이 없으면 로그아웃 상태다', () => {
    useTokenStore.setState({ token: { access: null, refresh: null }, hasHydrated: true });

    expect(renderHook(() => useIsLoggedIn()).result.current).toBe(false);
  });

  it('저장된 토큰을 불러오기 전에는 로그아웃 상태로 본다', () => {
    useTokenStore.setState({ token: { access: 'access', refresh: 'refresh' }, hasHydrated: false });

    expect(renderHook(() => useIsLoggedIn()).result.current).toBe(false);
  });
});
