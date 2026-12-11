// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import useDirtyFromInitial from './useDirtyFromInitial';

const setup = (initial: { title: string }) =>
  renderHook(({ value }) => useDirtyFromInitial(value), { initialProps: { value: initial } });

describe('useDirtyFromInitial', () => {
  afterEach(cleanup);

  it('처음 값 그대로면 바뀌지 않은 것으로 본다', () => {
    const { result, rerender } = setup({ title: '제목' });

    rerender({ value: { title: '제목' } });

    expect(result.current.isDirty).toBe(false);
  });

  it('처음 값과 다르면 바뀐 것으로 보고, 되돌리면 다시 바뀌지 않은 것으로 본다', () => {
    const { result, rerender } = setup({ title: '제목' });

    rerender({ value: { title: '수정' } });
    expect(result.current.isDirty).toBe(true);

    rerender({ value: { title: '제목' } });
    expect(result.current.isDirty).toBe(false);
  });

  it('resetInitial으로 기준을 옮기면 그 값과 비교한다', () => {
    const { result, rerender } = setup({ title: '제목' });
    rerender({ value: { title: '수정' } });

    act(() => result.current.resetInitial({ title: '수정' }));

    expect(result.current.isDirty).toBe(false);
  });
});
