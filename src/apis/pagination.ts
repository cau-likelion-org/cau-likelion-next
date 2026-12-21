import type { AxiosResponse } from 'axios';

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

export interface PageParams {
  page: number;
  size: number;
}

const MAX_PAGE_SIZE = 100;

export const fetchAllPages = async <T>(fetchPage: (params: PageParams) => Promise<AxiosResponse<PageResponse<T>>>) => {
  const items: T[] = [];
  for (let page = 1; ; page += 1) {
    const { data } = await fetchPage({ page, size: MAX_PAGE_SIZE });
    items.push(...data.content);
    if (!data.hasNext) return items;
  }
};
