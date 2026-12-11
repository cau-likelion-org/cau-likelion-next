// @vitest-environment jsdom
import { cleanup, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import useSessionToast from './useSessionToast';

const KEY = 'toastKey';

describe('useSessionToast', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('남겨진 값을 한 번 넘기고 지운다', () => {
    sessionStorage.setItem(KEY, '3');
    const onToast = vi.fn();

    renderHook(() => useSessionToast(KEY, onToast));
    vi.runAllTimers();

    expect(onToast).toHaveBeenCalledWith('3');
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it('값이 없으면 부르지 않는다', () => {
    const onToast = vi.fn();

    renderHook(() => useSessionToast(KEY, onToast));
    vi.runAllTimers();

    expect(onToast).not.toHaveBeenCalled();
  });

  it('개발 모드에서 effect가 두 번 실행돼도 값을 한 번 넘긴다', () => {
    sessionStorage.setItem(KEY, 'edited');
    const onToast = vi.fn();

    renderHook(() => useSessionToast(KEY, onToast), { wrapper: StrictMode });
    vi.runAllTimers();

    expect(onToast).toHaveBeenCalledTimes(1);
    expect(onToast).toHaveBeenCalledWith('edited');
  });
});
