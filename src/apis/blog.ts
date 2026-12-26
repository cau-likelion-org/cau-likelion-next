import axios from 'axios';
import { AuthTokens } from 'src/store/useTokenStore';
import { url } from '.';
import { getAuthAxios } from './authAxios';
import { fetchAllPages, PageResponse } from './pagination';

export type BlogCategory = 'ACTIVITY_REVIEW' | 'PROJECT_REVIEW' | 'CAREER' | 'ETC';

export interface BlogResponse {
  id: number;
  generationId: number;
  generationNumber: number;
  title: string;
  thumbnailUrl: string;
  category: BlogCategory;
  summary: string;
  writer: string;
  url: string;
  publishedDate: string | null;
  createdAt: string;
}

export interface BlogRequest {
  generationId: number;
  writer: string;
  url: string;
  category: BlogCategory;
}

export interface BlogListParams {
  generationId?: number;
  category?: BlogCategory;
  keyword?: string;
  page: number;
}

export const getBlogList = (params: BlogListParams) => {
  return axios.get<PageResponse<BlogResponse>>(`${url}/api/blogs`, { params }).then((res) => res.data);
};

export async function getBlogs() {
  return fetchAllPages((params) => axios.get<PageResponse<BlogResponse>>(`${url}/api/blogs`, { params }));
}

export const createBlog = (token: AuthTokens, form: BlogRequest) => {
  return getAuthAxios(token)
    .post<BlogResponse>('/api/blogs', form)
    .then((res) => res.data);
};

export const updateBlog = (token: AuthTokens, id: number, form: BlogRequest) => {
  return getAuthAxios(token)
    .put<BlogResponse>(`/api/blogs/${id}`, form)
    .then((res) => res.data);
};

export const deleteBlog = (token: AuthTokens, id: number) => {
  return getAuthAxios(token).delete(`/api/blogs/${id}`);
};
