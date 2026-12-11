// @vitest-environment jsdom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import useSessionFlag from './useSessionFlag';

const FLAG_KEY = 'signupSuccess';

describe('useSessionFlag', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(cleanup);

  it('플래그가 있으면 첫 렌더부터 참을 돌려주고, 다시 읽히지 않도록 플래그를 지운다', () => {
    sessionStorage.setItem(FLAG_KEY, 'true');

    const { result } = renderHook(() => useSessionFlag(FLAG_KEY));

    expect(result.current).toBe(true);
    expect(sessionStorage.getItem(FLAG_KEY)).toBeNull();
  });

  it('플래그가 없으면 거짓을 돌려준다', () => {
    const { result } = renderHook(() => useSessionFlag(FLAG_KEY));

    expect(result.current).toBe(false);
  });

  it("값이 'true'가 아니면 거짓을 돌려주고 플래그도 건드리지 않는다", () => {
    sessionStorage.setItem(FLAG_KEY, 'false');

    const { result } = renderHook(() => useSessionFlag(FLAG_KEY));

    expect(result.current).toBe(false);
    expect(sessionStorage.getItem(FLAG_KEY)).toBe('false');
  });
});
