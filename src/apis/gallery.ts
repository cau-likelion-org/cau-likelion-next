import axios from 'axios';
import { AuthTokens } from 'src/store/useTokenStore';
import { url } from '.';
import { getAuthAxios } from './authAxios';
import { PROJECT_CATEGORY_LABEL, ProjectCategoryCode } from './project';
import { PageResponse } from './pagination';

export type GalleryProjectCategory = ProjectCategoryCode;

export const GALLERY_PROJECT_CATEGORY_LABEL = PROJECT_CATEGORY_LABEL;

export interface GalleryProjectListItem {
  id: number;
  thumbnailUrl: string;
  title: string;
  generationNumber: number;
  category: GalleryProjectCategory;
  categoryDescription: string;
  startDate: string;
  endDate: string | null;
}

export interface GalleryProjectDetail {
  id: number;
  title: string;
  generationNumber: number;
  category: GalleryProjectCategory;
  categoryDescription: string;
  description: string;
  startDate: string;
  endDate: string | null;
  imageUrls: string[];
}

export interface GalleryProjectListParams {
  generationNumber?: number;
  category?: GalleryProjectCategory;
  page: number;
}

export const getGalleryProjectList = (params: GalleryProjectListParams) => {
  return axios
    .get<PageResponse<GalleryProjectListItem>>(`${url}/api/gallery/projects`, { params })
    .then((res) => res.data);
};

export const getGalleryProject = (id: number) => {
  return axios.get<GalleryProjectDetail>(`${url}/api/gallery/projects/${id}`).then((res) => res.data);
};

export interface GalleryProjectCreateRequestPayload {
  generationId: number;
  category: GalleryProjectCategory;
  title: string;
  description?: string;
  startDate: string;
  endDate?: string;
  thumbnailUrl?: string;
  imageUrls: string[];
}

export type GalleryProjectUpdateRequestPayload = Omit<GalleryProjectCreateRequestPayload, 'imageUrls'> & {
  imageUrls?: string[];
};

export const createGalleryProject = (token: AuthTokens, payload: GalleryProjectCreateRequestPayload) => {
  return getAuthAxios(token)
    .post<GalleryProjectDetail>('/api/gallery/projects', payload)
    .then((res) => res.data);
};

export const updateGalleryProject = (token: AuthTokens, id: number, payload: GalleryProjectUpdateRequestPayload) => {
  return getAuthAxios(token)
    .put<GalleryProjectDetail>(`/api/gallery/projects/${id}`, payload)
    .then((res) => res.data);
};

export const deleteGalleryProject = (token: AuthTokens, id: number) => {
  return getAuthAxios(token).delete(`/api/gallery/projects/${id}`);
};
