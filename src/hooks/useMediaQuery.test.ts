// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import useMediaQuery from './useMediaQuery';

const mockMatchMedia = (initial: boolean) => {
  let matches = initial;
  const listeners = new Set<() => void>();
  window.matchMedia = vi.fn().mockImplementation(() => ({
    get matches() {
      return matches;
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));
  return {
    change: (next: boolean) => {
      matches = next;
      listeners.forEach((listener) => listener());
    },
    listeners,
  };
};

describe('useMediaQuery', () => {
  afterEach(cleanup);

  it('미디어 쿼리가 맞는지 돌려주고, 조건이 바뀌면 다시 그린다', () => {
    const media = mockMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery('(max-width: 767px)'));
    expect(result.current).toBe(false);

    act(() => media.change(true));

    expect(result.current).toBe(true);
  });

  it('언마운트되면 변경 감지를 멈춘다', () => {
    const media = mockMatchMedia(true);
    const { unmount } = renderHook(() => useMediaQuery('(max-width: 767px)'));
    expect(media.listeners.size).toBe(1);

    unmount();

    expect(media.listeners.size).toBe(0);
  });
});
