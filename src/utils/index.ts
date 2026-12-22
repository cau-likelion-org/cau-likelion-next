import axios from 'axios';
import { COMMON_PART_NAME } from '@utils/constant';

// 서버가 내려주는 실패 사유(중복, 형식 오류, 마감 초과 등)를 그대로 보여줄 때 사용
export const getServerMessage = (error: unknown) => {
  if (!axios.isAxiosError(error)) return undefined;
  const data: unknown = error.response?.data;
  if (typeof data === 'string') return data.trim() || undefined;
  const message = (data as { message?: unknown } | undefined)?.message;
  return typeof message === 'string' && message.trim() ? message : undefined;
};

// 서버 응답의 code(RECRUITMENT_LOGIN_FAILED 등)로 실패 사유를 나눠 안내할 때 사용
export const getServerErrorCode = (error: unknown) => {
  if (!axios.isAxiosError(error)) return undefined;
  const code = (error.response?.data as { code?: unknown } | undefined)?.code;
  return typeof code === 'string' ? code : undefined;
};

export const invertRecord = <K extends string, V extends string>(record: Record<K, V>) =>
  Object.fromEntries(Object.entries(record).map(([key, value]) => [value, key])) as Record<V, K>;

const BYTES_PER_KB = 1024;
const BYTES_PER_MB = 1024 * 1024;
// 1MB 미만은 KB, 이상은 MB로 소수점 한 자리까지 표시한다 (2.0MB → 2MB)
export const formatFileSize = (bytes: number) => {
  if (bytes < BYTES_PER_MB) return `${Math.max(1, Math.round(bytes / BYTES_PER_KB))}KB`;
  return `${Number((bytes / BYTES_PER_MB).toFixed(1))}MB`;
};

// 서버가 원본 파일명 없이 업로드된 파일 URL만 줄 때 화면에 보여 줄 이름으로 쓴다
export const getFileNameFromUrl = (url: string) => {
  const lastSegment = url.split(/[?#]/)[0].split('/').pop() ?? '';
  try {
    return decodeURIComponent(lastSegment) || url;
  } catch {
    return lastSegment || url;
  }
};

// 갤러리 게시물 파트 선택지에만 있는 "공통"은 관리자 화면의 파트 목록·드롭다운에서는 제외한다
export const excludeCommonPart = <T extends { name: string }>(parts: T[]) =>
  parts.filter((part) => part.name !== COMMON_PART_NAME);

// 백엔드 기수 API(GenerationService)와 같은 규칙: 이름에 든 단어로 순서를 정하고, 없는 파트는 맨 뒤에 둔다
const PART_ORDER_KEYWORDS = ['공통', '기획', '디자인', '프론트', '백엔드'];

const getPartOrder = (name: string) => {
  const index = PART_ORDER_KEYWORDS.findIndex((keyword) => name.includes(keyword));
  return index === -1 ? PART_ORDER_KEYWORDS.length : index;
};

export const comparePartNames = (a: string, b: string) => getPartOrder(a) - getPartOrder(b);

export const comparePartThenName = (
  a: { partName: string | null; name: string },
  b: { partName: string | null; name: string },
) => comparePartNames(a.partName ?? '', b.partName ?? '') || a.name.localeCompare(b.name, 'ko');

export const toGenerationLabel = (generation: number | string) => `${generation}기`;

// 기수 필터 선택지: 중복과 빈 값을 빼고 최신 기수부터 '14기' 형식으로 ('전체'는 쓰는 쪽에서 붙인다)
export const toGenerationOptions = (generations: (number | string)[]) =>
  [...new Set(generations.map(Number))]
    .filter((generation) => generation > 0)
    .sort((a, b) => b - a)
    .map(toGenerationLabel);
