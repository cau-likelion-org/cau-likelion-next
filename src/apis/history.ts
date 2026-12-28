import axios from 'axios';
import { AuthTokens } from 'src/store/useTokenStore';
import { url } from '.';
import { getAuthAxios } from './authAxios';
import { PageResponse } from './pagination';

export interface HistoryListItem {
  id: number;
  thumbnailUrl: string;
  title: string;
  generationNumber: number;
  startDate: string;
  endDate: string | null;
}

export interface HistoryDetail {
  id: number;
  title: string;
  generationNumber: number;
  description: string;
  startDate: string;
  endDate: string | null;
  imageUrls: string[];
}

export interface HistoryListParams {
  generationNumber?: number;
  page: number;
}

export const getHistoryList = (params: HistoryListParams) => {
  return axios.get<PageResponse<HistoryListItem>>(`${url}/api/gallery/histories`, { params }).then((res) => res.data);
};

export const getHistory = (id: number) => {
  return axios.get<HistoryDetail>(`${url}/api/gallery/histories/${id}`).then((res) => res.data);
};

export interface HistoryCreateRequestPayload {
  generationId: number;
  title: string;
  description?: string;
  startDate: string;
  endDate?: string;
  thumbnailUrl?: string;
  imageUrls: string[];
}

export interface HistoryUpdateRequestPayload {
  generationId: number;
  title: string;
  description?: string;
  startDate: string;
  endDate?: string;
  thumbnailUrl?: string;
  imageUrls?: string[];
}

export const createHistory = (token: AuthTokens, payload: HistoryCreateRequestPayload) => {
  return getAuthAxios(token)
    .post<HistoryDetail>('/api/gallery/histories', payload)
    .then((res) => res.data);
};

export const updateHistory = (token: AuthTokens, id: number, payload: HistoryUpdateRequestPayload) => {
  return getAuthAxios(token)
    .put<HistoryDetail>(`/api/gallery/histories/${id}`, payload)
    .then((res) => res.data);
};

export const deleteHistory = (token: AuthTokens, id: number) => {
  return getAuthAxios(token).delete(`/api/gallery/histories/${id}`);
};
