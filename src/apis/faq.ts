import axios from 'axios';
import { AuthTokens } from 'src/store/useTokenStore';
import { url } from '.';
import { getAuthAxios } from './authAxios';

export interface FaqResponse {
  id: number;
  question: string;
  answer: string;
}

export interface FaqRequest {
  question: string;
  answer: string;
}

export async function getFaqs(token?: AuthTokens) {
  const { data } = token
    ? await getAuthAxios(token).get<FaqResponse[]>('/api/admin/faqs')
    : await axios.get<FaqResponse[]>(`${url}/api/admin/faqs`);
  return data;
}

export const createFaq = (token: AuthTokens, form: FaqRequest) => {
  return getAuthAxios(token)
    .post<FaqResponse>('/api/admin/faqs', form)
    .then((res) => res.data);
};

export const updateFaq = (token: AuthTokens, id: number, form: FaqRequest) => {
  return getAuthAxios(token)
    .put<FaqResponse>(`/api/admin/faqs/${id}`, form)
    .then((res) => res.data);
};

export const deleteFaq = (token: AuthTokens, id: number) => {
  return getAuthAxios(token).delete(`/api/admin/faqs/${id}`);
};
