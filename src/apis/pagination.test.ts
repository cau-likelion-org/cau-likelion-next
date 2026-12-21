import type { AxiosResponse } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { fetchAllPages, PageParams, PageResponse } from './pagination';

const pageOf = (content: number[], hasNext: boolean) =>
  ({ data: { content, page: 1, size: 100, totalElements: 0, totalPages: 0, hasNext } }) as AxiosResponse<
    PageResponse<number>
  >;

describe('fetchAllPages', () => {
  it('다음 페이지가 없을 때까지 이어 받아 한 배열로 합친다', async () => {
    const fetchPage = vi
      .fn<(params: PageParams) => Promise<AxiosResponse<PageResponse<number>>>>()
      .mockResolvedValueOnce(pageOf([1, 2], true))
      .mockResolvedValueOnce(pageOf([3], false));

    await expect(fetchAllPages(fetchPage)).resolves.toEqual([1, 2, 3]);
    expect(fetchPage.mock.calls.map(([params]) => params)).toEqual([
      { page: 1, size: 100 },
      { page: 2, size: 100 },
    ]);
  });

  it('한 페이지로 끝나면 한 번만 요청한다', async () => {
    const fetchPage = vi.fn().mockResolvedValue(pageOf([], false));

    await expect(fetchAllPages(fetchPage)).resolves.toEqual([]);
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });
});
