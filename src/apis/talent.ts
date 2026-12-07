import axios from 'axios';
import { AuthTokens } from 'src/store/useTokenStore';
import { url } from '.';
import { getAuthAxios } from './authAxios';

export interface TalentResponse {
  id: number;
  partName: string;
  content: string;
}

export interface TalentRequest {
  partName: string;
  content: string;
}

export const getTalents = (token?: AuthTokens) => {
  if (token)
    return getAuthAxios(token)
      .get<TalentResponse[]>('/api/admin/desired-talents')
      .then((res) => res.data);
  return axios.get<TalentResponse[]>(`${url}/api/admin/desired-talents`).then((res) => res.data);
};

export const createTalent = (token: AuthTokens, form: TalentRequest) => {
  return getAuthAxios(token)
    .post<TalentResponse>('/api/admin/desired-talents', form)
    .then((res) => res.data);
};

export const updateTalent = (token: AuthTokens, id: number, form: TalentRequest) => {
  return getAuthAxios(token)
    .put<TalentResponse>(`/api/admin/desired-talents/${id}`, form)
    .then((res) => res.data);
};

export const deleteTalent = (token: AuthTokens, id: number) => {
  return getAuthAxios(token).delete(`/api/admin/desired-talents/${id}`);
};
