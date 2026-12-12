import axios from 'axios';
import { AuthTokens } from 'src/store/useTokenStore';
import { url } from '.';
import { getAuthAxios } from './authAxios';

export type PageNavigation = 'INTRO_CURRICULUM' | 'PROJECT' | 'GALLERY_SESSION' | 'GALLERY_PROJECT' | 'GALLERY_HISTORY';

export interface ActivityResponse {
  id: number;
  name: string;
  imageUrl: string;
  introduction: string;
  description: string;
  buttonName: string;
  pageNavigation: PageNavigation;
}

export interface ActivityRequest {
  name: string;
  imageUrl: string;
  introduction: string;
  description: string;
  buttonName: string;
  pageNavigation: PageNavigation;
}

export async function getActivities(token?: AuthTokens) {
  const { data } = token
    ? await getAuthAxios(token).get<ActivityResponse[]>('/api/admin/activities')
    : await axios.get<ActivityResponse[]>(`${url}/api/admin/activities`);
  return data;
}

export const createActivity = (token: AuthTokens, form: ActivityRequest) => {
  return getAuthAxios(token)
    .post<ActivityResponse>('/api/admin/activities', form)
    .then((res) => res.data);
};

export const updateActivity = (token: AuthTokens, id: number, form: ActivityRequest) => {
  return getAuthAxios(token)
    .put<ActivityResponse>(`/api/admin/activities/${id}`, form)
    .then((res) => res.data);
};

export const deleteActivity = (token: AuthTokens, id: number) => {
  return getAuthAxios(token).delete(`/api/admin/activities/${id}`);
};
