import {
  LinkPlatform,
  PROJECT_CATEGORY_LABEL,
  ProjectCategoryCode,
  ProjectLinkPayload,
  ProjectMemberPayload,
  ProjectRequestPayload,
  ProjectResponseDto,
} from 'src/apis/project';
import { PROJECT_CATEGORY_OPTIONS } from '@utils/constant';
import { invertRecord } from '@utils/index';
import type { ExtraPart } from './ExtraPartFields';
import type { LinkRow } from './LinkFields';

export const MAX_IMAGE_COUNT = 4;
export const LINK_TYPE_OPTIONS = ['Web', 'GitHub', 'Behance'];

const LINK_TYPE_TO_PLATFORM: Record<string, LinkPlatform> = {
  Web: 'WEB',
  GitHub: 'GITHUB',
  Behance: 'BEHANCE',
};
const PLATFORM_TO_LINK_TYPE: Record<LinkPlatform, string> = {
  GITHUB: 'GitHub',
  WEB: 'Web',
  BEHANCE: 'Behance',
};

const CATEGORY_LABEL_TO_CODE: Record<string, ProjectCategoryCode> = invertRecord(PROJECT_CATEGORY_LABEL);

export const PART_LABELS = {
  pm: '기획',
  design: '디자인',
  frontend: '프론트엔드',
  backend: '백엔드',
} as const;
export type PartKey = keyof typeof PART_LABELS;
export const PART_KEYS = Object.keys(PART_LABELS) as PartKey[];
const KNOWN_PART_LABELS: string[] = Object.values(PART_LABELS);
const EXTRA_PART_FALLBACK_NAME = '기타';

export interface ProjectFormValues {
  title: string;
  subtitle: string;
  description: string;
  generation: string;
  category: string;
  teamName: string;
  members: Record<PartKey, string[]>;
  extraParts: ExtraPart[];
  dateRange: [string, string];
  techStackItems: string[];
  banner: string;
  linkRows: LinkRow[];
}

export const toInitialImageSlots = (data: ProjectResponseDto | undefined) => {
  const sortedImages = data ? [...data.images].sort((a, b) => a.displayOrder - b.displayOrder) : [];
  return {
    initialImages: Array.from({ length: MAX_IMAGE_COUNT }, (_, index) => sortedImages[index]?.imageUrl ?? null),
    initialFeaturedIndex: Math.max(
      sortedImages.findIndex((image) => image.isMain),
      0,
    ),
  };
};

// 파트·링크 행의 id는 1부터 매기고, 이후 추가되는 행은 getLastRowId 다음 번호부터 쓴다
export const toProjectFormValues = (data: ProjectResponseDto | undefined): ProjectFormValues => {
  let lastId = 0;
  const nextId = () => {
    lastId += 1;
    return lastId;
  };
  const membersByPart = (part: string) =>
    data?.members.filter((member) => member.part === part).map((member) => member.name) ?? [];

  const extraPartMembers = (data?.members ?? [])
    .filter((member) => !KNOWN_PART_LABELS.includes(member.part))
    .reduce<Record<string, string[]>>((acc, member) => {
      const key = member.part || EXTRA_PART_FALLBACK_NAME;
      acc[key] = [...(acc[key] ?? []), member.name];
      return acc;
    }, {});

  const linkRows = (data?.links ?? []).map((link) => ({
    id: nextId(),
    type: PLATFORM_TO_LINK_TYPE[link.platform],
    url: link.url,
  }));

  return {
    title: data?.title ?? '',
    subtitle: data?.tagline ?? '',
    description: data?.summary?.replace(/\\n/g, '\n') ?? '',
    generation: data ? String(data.generationNumber) : '',
    category: data ? PROJECT_CATEGORY_LABEL[data.category] : PROJECT_CATEGORY_OPTIONS[0],
    teamName: data?.teamName ?? '',
    members: {
      pm: membersByPart(PART_LABELS.pm),
      design: membersByPart(PART_LABELS.design),
      frontend: membersByPart(PART_LABELS.frontend),
      backend: membersByPart(PART_LABELS.backend),
    },
    extraParts: Object.entries(extraPartMembers).map(([name, members]) => ({ id: nextId(), name, members })),
    dateRange: [data?.startDate ?? '', data?.endDate ?? ''],
    techStackItems: data?.stack
      ? data.stack
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      : [],
    banner: data?.banner ?? '',
    linkRows: linkRows.length > 0 ? linkRows : [{ id: nextId(), type: LINK_TYPE_OPTIONS[0], url: '' }],
  };
};

export const getLastRowId = ({ extraParts, linkRows }: ProjectFormValues) =>
  Math.max(0, ...extraParts.map((part) => part.id), ...linkRows.map((row) => row.id));

// 이미지는 업로드가 끝나야 URL이 생기므로 빈 배열로 두고 제출 직전에 채운다
export const toProjectPayload = (values: ProjectFormValues, generationId: number): ProjectRequestPayload | null => {
  const categoryCode = CATEGORY_LABEL_TO_CODE[values.category];
  if (!categoryCode) return null;

  const members: ProjectMemberPayload[] = [
    ...PART_KEYS.flatMap((key) => values.members[key].map((name) => ({ name, part: PART_LABELS[key] }))),
    ...values.extraParts.flatMap((part) =>
      part.members.map((name) => ({ name, part: part.name || EXTRA_PART_FALLBACK_NAME })),
    ),
  ];

  const links: ProjectLinkPayload[] = values.linkRows
    .filter((row) => row.url.trim())
    .map((row) => ({ platform: LINK_TYPE_TO_PLATFORM[row.type], url: row.url.trim() }));

  return {
    generationId,
    title: values.title,
    category: categoryCode,
    stack: values.techStackItems.join(', '),
    tagline: values.subtitle,
    summary: values.description,
    teamName: values.teamName,
    startDate: values.dateRange[0],
    endDate: values.dateRange[1],
    banner: values.banner || undefined,
    images: [],
    links,
    members,
  };
};
