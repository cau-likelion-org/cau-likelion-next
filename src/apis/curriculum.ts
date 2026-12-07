import axios from 'axios';
import { AuthTokens } from 'src/store/useTokenStore';
import { url } from '.';
import { getAuthAxios } from './authAxios';

export interface CurriculumResponse {
  id: number;
  trackId: number;
  trackKoName: string;
  week: string;
  title: string;
  description: string;
}

export interface CurriculumRequest {
  trackId: number;
  week: string;
  title: string;
  description: string;
}

export const getCurriculums = (token?: AuthTokens) => {
  if (token)
    return getAuthAxios(token)
      .get<CurriculumResponse[]>('/api/admin/curriculums')
      .then((res) => res.data);
  return axios.get<CurriculumResponse[]>(`${url}/api/admin/curriculums`).then((res) => res.data);
};

export const createCurriculum = (token: AuthTokens, form: CurriculumRequest) => {
  return getAuthAxios(token)
    .post<CurriculumResponse>('/api/admin/curriculums', form)
    .then((res) => res.data);
};

export const updateCurriculum = (token: AuthTokens, id: number, form: CurriculumRequest) => {
  return getAuthAxios(token)
    .put<CurriculumResponse>(`/api/admin/curriculums/${id}`, form)
    .then((res) => res.data);
};

export const deleteCurriculum = (token: AuthTokens, id: number) => {
  return getAuthAxios(token).delete(`/api/admin/curriculums/${id}`);
};
