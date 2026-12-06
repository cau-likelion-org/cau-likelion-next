// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import useToast from './useToast';

describe('useToast', () => {
  afterEach(cleanup);

  it('처음에는 토스트를 띄우지 않는다', () => {
    const { result } = renderHook(() => useToast());

    expect(result.current.toastProps.show).toBe(false);
  });

  it('종류와 메시지를 받아 토스트를 띄운다', () => {
    const { result } = renderHook(() => useToast());

    act(() => result.current.showToast('negative', '저장에 실패했습니다.'));

    expect(result.current.toastProps).toMatchObject({ variant: 'negative', text: '저장에 실패했습니다.', show: true });
  });

  it('토스트가 사라지면 메시지만 비우고 종류는 유지한다', () => {
    const { result } = renderHook(() => useToast());
    act(() => result.current.showToast('negative', '저장에 실패했습니다.'));

    act(() => result.current.toastProps.onHidden());

    expect(result.current.toastProps).toMatchObject({ variant: 'negative', show: false });
  });

  it('처음 띄울 토스트를 받을 수 있다', () => {
    const { result } = renderHook(() => useToast(() => ({ variant: 'negative', message: '로그인에 실패했어요.' })));

    expect(result.current.toastProps).toMatchObject({ variant: 'negative', text: '로그인에 실패했어요.', show: true });
  });
});
