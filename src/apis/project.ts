import axios from 'axios';
import { AuthTokens } from 'src/store/useTokenStore';
import { url } from '.';
import { getAuthAxios } from './authAxios';
import { fetchAllPages, PageResponse } from './pagination';

export const PROJECT_DELETED_FLAG_KEY = 'project_deleted';
export const PROJECT_CREATED_FLAG_KEY = 'project_created';
export const PROJECT_UPDATED_FLAG_KEY = 'project_updated';

export const PROJECT_CATEGORY_LABEL: Record<ProjectCategoryCode, string> = {
  IDEATHON: '아이디어톤',
  HACKATHON: '해커톤',
  CHUNGKATHON: '중커톤',
  ETC: '기타',
};

const sortImagesByOrder = (images: ProjectImageDto[]) => [...images].sort((a, b) => a.displayOrder - b.displayOrder);

export const getProjectThumbnail = (images: ProjectImageDto[]) => {
  const sorted = sortImagesByOrder(images);
  return (sorted.find((image) => image.isMain) ?? sorted[0])?.imageUrl ?? '';
};

export const getSortedProjectImages = (images: ProjectImageDto[]) =>
  sortImagesByOrder(images).map((image) => image.imageUrl);

export interface ProjectListItem {
  id: number;
  title: string;
  thumbnail: string;
  description?: string;
  subtitle?: string;
  category: string;
  banner?: string;
  startDate?: string; // 프로젝트 시작일 (목록 정렬 기준)
}

export type ProjectsByGeneration = Record<string, ProjectListItem[]>;

export async function getProjects(): Promise<ProjectsByGeneration> {
  const data = await fetchAllPages((params) =>
    axios.get<PageResponse<ProjectResponseDto>>(`${url}/api/projects`, { params, timeout: 5000 }),
  );

  return data.reduce<ProjectsByGeneration>((grouped, project) => {
    const generation = String(project.generationNumber);
    (grouped[generation] ??= []).push({
      id: project.id,
      title: project.title,
      thumbnail: getProjectThumbnail(project.images),
      subtitle: project.tagline,
      description: project.summary,
      category: PROJECT_CATEGORY_LABEL[project.category],
      banner: project.banner,
      startDate: project.startDate,
    });
    return grouped;
  }, {});
}

export async function getProjectDetail(id: string) {
  const { data } = await axios.get<ProjectResponseDto>(`${url}/api/projects/${id}`, { timeout: 5000 });
  return data;
}

export type ProjectCategoryCode = 'IDEATHON' | 'HACKATHON' | 'CHUNGKATHON' | 'ETC';
export type LinkPlatform = 'GITHUB' | 'WEB' | 'BEHANCE';

export interface ProjectImagePayload {
  imageUrl: string;
  isMain: boolean;
  displayOrder: number;
}

export interface ProjectLinkPayload {
  platform: LinkPlatform;
  url: string;
}

export interface ProjectMemberPayload {
  name: string;
  part: string;
}

export interface ProjectRequestPayload {
  generationId: number;
  title: string;
  category: ProjectCategoryCode;
  stack: string;
  tagline: string;
  summary: string;
  teamName: string;
  startDate: string;
  endDate: string;
  banner?: string;
  images: ProjectImagePayload[];
  links: ProjectLinkPayload[];
  members: ProjectMemberPayload[];
}

export interface ProjectImageDto {
  id: number;
  imageUrl: string;
  isMain: boolean;
  displayOrder: number;
}

export interface ProjectLinkDto {
  id: number;
  platform: LinkPlatform;
  url: string;
}

export interface ProjectMemberDto {
  id: number;
  name: string;
  part: string;
}

export interface ProjectResponseDto {
  id: number;
  generationId: number;
  generationNumber: number;
  title: string;
  category: ProjectCategoryCode;
  stack: string;
  tagline: string;
  summary: string;
  teamName: string;
  startDate: string;
  endDate: string;
  banner: string;
  images: ProjectImageDto[];
  links: ProjectLinkDto[];
  members: ProjectMemberDto[];
}

export const ADMIN_PROJECT_QUERY_KEY = ['adminProject'];

export const getProjectById = async (token: AuthTokens, id: number) => {
  const authAxios = getAuthAxios(token);
  const response = await authAxios.get<ProjectResponseDto>(`/api/projects/${id}`);
  return response.data;
};

export const createProject = async (token: AuthTokens, payload: ProjectRequestPayload) => {
  const authAxios = getAuthAxios(token);
  const response = await authAxios.post<ProjectResponseDto>('/api/projects', payload);
  return response.data;
};

export const updateProject = async (token: AuthTokens, id: number, payload: ProjectRequestPayload) => {
  const authAxios = getAuthAxios(token);
  const response = await authAxios.put<ProjectResponseDto>(`/api/projects/${id}`, payload);
  return response.data;
};

export const deleteProject = async (token: AuthTokens, id: number) => {
  const authAxios = getAuthAxios(token);
  await authAxios.delete(`/api/projects/${id}`);
};

export type ProjectCategory = ProjectCategoryCode;

export interface LandingProjectListItem {
  id: number;
  generationNumber: number;
  title: string;
  category: ProjectCategory;
  banner: string;
  isExposed: boolean;
  thumbnail: string;
}

interface LandingProjectListResponseItem extends Omit<LandingProjectListItem, 'thumbnail'> {
  images: ProjectImageDto[];
}

// 랜딩페이지 프로젝트 캐러셀 전용 — GET /api/projects 응답 중 캐러셀에 필요한 필드만 사용
export async function getProjectList(): Promise<LandingProjectListItem[]> {
  const data = await fetchAllPages((params) =>
    axios.get<PageResponse<LandingProjectListResponseItem>>(`${url}/api/projects`, { params }),
  );
  return data.map(({ images, ...rest }) => ({ ...rest, thumbnail: getProjectThumbnail(images) }));
}

export interface AdminProjectListItem {
  id: number;
  title: string;
  generationNumber: number;
  category: ProjectCategory;
  banner: string;
  isExposed: boolean;
  thumbnail: string;
}

interface AdminProjectListResponseItem extends Omit<AdminProjectListItem, 'thumbnail'> {
  images: ProjectImageDto[];
}

export const getAdminProjectList = () => {
  return fetchAllPages((params) =>
    axios.get<PageResponse<AdminProjectListResponseItem>>(`${url}/api/projects`, { params }),
  ).then((data) => data.map(({ images, ...rest }) => ({ ...rest, thumbnail: getProjectThumbnail(images) })));
};

export const updateProjectExposure = (token: AuthTokens, exposedProjectIds: number[]) => {
  return getAuthAxios(token)
    .put<AdminProjectListItem[]>('/api/admin/landing/projects/exposure', { exposedProjectIds })
    .then((res) => res.data);
};
