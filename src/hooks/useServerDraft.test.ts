// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import useServerDraft from './useServerDraft';

const toLabels = (items?: string[]) => (items ?? []).map((item) => `#${item}`);

const setup = (initial?: string[], keepDraft = false) =>
  renderHook(({ items, editing }) => useServerDraft([items], () => toLabels(items), editing), {
    initialProps: { items: initial, editing: keepDraft },
  });

describe('useServerDraft', () => {
  afterEach(cleanup);

  it('서버 데이터를 화면용 값으로 바꿔 들고 있는다', () => {
    const { result } = setup(['a']);

    expect(result.current[0]).toEqual(['#a']);
  });

  it('조회된 데이터가 바뀌면 화면 값을 다시 맞춘다', () => {
    const { result, rerender } = setup(undefined);

    rerender({ items: ['a', 'b'], editing: false });

    expect(result.current[0]).toEqual(['#a', '#b']);
  });

  it('편집 중에는 데이터가 바뀌어도 고친 값을 덮어쓰지 않는다', () => {
    const { result, rerender } = setup(['a'], true);
    act(() => result.current[1](['#수정']));

    rerender({ items: ['b'], editing: true });

    expect(result.current[0]).toEqual(['#수정']);
  });

  it('화면 값이 서버 값과 다를 때만 isDirty가 참이다', () => {
    const { result } = setup(['a'], true);
    expect(result.current[2].isDirty).toBe(false);

    act(() => result.current[1](['#수정']));
    expect(result.current[2].isDirty).toBe(true);

    act(() => result.current[1](['#a']));
    expect(result.current[2].isDirty).toBe(false);
  });

  it('편집 중 서버 값이 바뀌면 새 서버 값과 비교한다', () => {
    const { result, rerender } = setup(['a'], true);

    rerender({ items: ['b'], editing: true });

    expect(result.current[0]).toEqual(['#a']);
    expect(result.current[2].isDirty).toBe(true);
  });

  it('되돌리면 서버 값으로 맞춘다', () => {
    const { result } = setup(['a'], true);
    act(() => result.current[1](['#수정']));

    act(() => result.current[2].reset());

    expect(result.current[0]).toEqual(['#a']);
  });
});
