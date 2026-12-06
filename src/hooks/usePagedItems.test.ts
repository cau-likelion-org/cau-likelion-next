// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import usePagedItems from './usePagedItems';

const items = [1, 2, 3, 4, 5];

describe('usePagedItems', () => {
  afterEach(cleanup);

  it('첫 페이지 항목과 전체 페이지 수를 계산한다', () => {
    const { result } = renderHook(() => usePagedItems(items, 2));

    expect(result.current).toMatchObject({ currentPage: 1, totalPage: 3, pageItems: [1, 2] });
  });

  it('페이지를 바꾸면 그 페이지 항목을 돌려준다', () => {
    const { result } = renderHook(() => usePagedItems(items, 2));

    act(() => result.current.setPage(3));

    expect(result.current.pageItems).toEqual([5]);
  });

  it('항목이 없어도 전체 페이지는 1이다', () => {
    const { result } = renderHook(() => usePagedItems([], 2));

    expect(result.current).toMatchObject({ currentPage: 1, totalPage: 1, pageItems: [] });
  });

  it('목록이 줄어 현재 페이지가 사라지면 마지막 페이지를 보여준다', () => {
    const { result, rerender } = renderHook(({ list }) => usePagedItems(list, 2), { initialProps: { list: items } });
    act(() => result.current.setPage(3));

    rerender({ list: [1, 2, 3] });

    expect(result.current).toMatchObject({ currentPage: 2, pageItems: [3] });
  });
});
