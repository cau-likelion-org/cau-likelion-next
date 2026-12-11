import { AuthTokens } from 'src/store/useTokenStore';
import { resizeImageFile } from '@utils/resizeImage';
import { getAuthAxios } from './authAxios';

export type UploadDomain = 'PROJECT' | 'HISTORY' | 'SESSION' | 'ACTIVITY' | 'ROADMAP' | 'ASSIGNMENT';

export interface FileUploadResponse {
  url: string;
}

export const uploadFile = (token: AuthTokens, domain: UploadDomain, file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  return getAuthAxios(token)
    .post<FileUploadResponse>(`/api/files/${domain}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((res) => res.data);
};

// 긴 변을 maxDimension 이하로 줄이고 WebP로 바꿔 올린 뒤 주소를 돌려준다
export const uploadImage = async (token: AuthTokens, domain: UploadDomain, file: File, maxDimension?: number) => {
  const converted = await resizeImageFile(file, 'image/webp', maxDimension);
  const { url } = await uploadFile(token, domain, converted);
  return url;
};
