import { describe, expect, it } from 'vitest';

import type { ProjectResponseDto } from 'src/apis/project';
import { getLastRowId, toInitialImageSlots, toProjectFormValues, toProjectPayload } from './projectFormValues';

const project: ProjectResponseDto = {
  id: 1,
  generationId: 14,
  generationNumber: 13,
  title: '멋사 프로젝트',
  category: 'HACKATHON',
  stack: 'React, Spring ,  , Figma',
  tagline: '한 줄 소개',
  summary: '프로젝트 설명',
  teamName: '사자팀',
  startDate: '2026-07-01',
  endDate: '2026-08-31',
  banner: '최우수상',
  images: [
    { id: 1, imageUrl: 'b.png', isMain: true, displayOrder: 1 },
    { id: 2, imageUrl: 'a.png', isMain: false, displayOrder: 0 },
  ],
  links: [
    { id: 1, platform: 'GITHUB', url: 'https://github.com/likelion' },
    { id: 2, platform: 'WEB', url: 'https://likelion.example.com' },
  ],
  members: [
    { id: 1, name: '김기획', part: '기획' },
    { id: 2, name: '이디자', part: '디자인' },
    { id: 3, name: '박프론', part: '프론트엔드' },
    { id: 4, name: '최백엔', part: '백엔드' },
    { id: 5, name: '정데이', part: '데이터' },
    { id: 6, name: '한데이', part: '데이터' },
    { id: 7, name: '오무명', part: '' },
  ],
};

describe('toProjectFormValues', () => {
  it('새 프로젝트는 빈 값과 첫 카테고리, 빈 링크 행 하나로 시작한다', () => {
    const values = toProjectFormValues(undefined);
    expect(values).toMatchObject({
      title: '',
      generation: '',
      category: '아이디어톤',
      members: { pm: [], design: [], frontend: [], backend: [] },
      extraParts: [],
      dateRange: ['', ''],
      techStackItems: [],
      banner: '',
    });
    expect(values.linkRows).toEqual([{ id: 1, type: 'Web', url: '' }]);
  });

  it('기본 파트 멤버는 파트별로, 나머지 파트는 이름별로 묶고 파트명이 없으면 기타로 둔다', () => {
    const values = toProjectFormValues(project);
    expect(values.members).toEqual({ pm: ['김기획'], design: ['이디자'], frontend: ['박프론'], backend: ['최백엔'] });
    expect(values.extraParts.map(({ name, members }) => ({ name, members }))).toEqual([
      { name: '데이터', members: ['정데이', '한데이'] },
      { name: '기타', members: ['오무명'] },
    ]);
  });

  it('기술 스택은 쉼표로 나눠 공백과 빈 항목을 버리고, 링크는 화면의 종류 이름으로 바꾼다', () => {
    const values = toProjectFormValues(project);
    expect(values.techStackItems).toEqual(['React', 'Spring', 'Figma']);
    expect(values.linkRows.map(({ type, url }) => ({ type, url }))).toEqual([
      { type: 'GitHub', url: 'https://github.com/likelion' },
      { type: 'Web', url: 'https://likelion.example.com' },
    ]);
    expect(values.category).toBe('해커톤');
    expect(values.generation).toBe('13');
  });

  it('파트·링크 행 id는 겹치지 않고, 마지막 id를 알려 준다', () => {
    const values = toProjectFormValues(project);
    const ids = [...values.extraParts, ...values.linkRows].map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(getLastRowId(values)).toBe(Math.max(...ids));
    expect(getLastRowId(toProjectFormValues(undefined))).toBe(1);
  });
});

describe('toInitialImageSlots', () => {
  it('표시 순서대로 정렬해 4칸을 채우고 대표 이미지 위치를 찾는다', () => {
    expect(toInitialImageSlots(project)).toEqual({
      initialImages: ['a.png', 'b.png', null, null],
      initialFeaturedIndex: 1,
    });
  });

  it('대표 이미지가 없으면 첫 칸을, 프로젝트가 없으면 빈 4칸을 쓴다', () => {
    const noMain = { ...project, images: project.images.map((image) => ({ ...image, isMain: false })) };
    expect(toInitialImageSlots(noMain).initialFeaturedIndex).toBe(0);
    expect(toInitialImageSlots(undefined)).toEqual({
      initialImages: [null, null, null, null],
      initialFeaturedIndex: 0,
    });
  });
});

describe('toProjectPayload', () => {
  it('설명에 글자로 저장된 \\n은 줄바꿈으로 불러와 저장한다', () => {
    const values = toProjectFormValues({ ...project, summary: '첫 줄\\n둘째 줄' });
    expect(values.description).toBe('첫 줄\n둘째 줄');
    expect(toProjectPayload(values, project.generationId)?.summary).toBe('첫 줄\n둘째 줄');
  });

  it('불러온 값을 그대로 저장하면 서버에 같은 내용을 보낸다', () => {
    const payload = toProjectPayload(toProjectFormValues(project), project.generationId);
    expect(payload).toEqual({
      generationId: 14,
      title: '멋사 프로젝트',
      category: 'HACKATHON',
      stack: 'React, Spring, Figma',
      tagline: '한 줄 소개',
      summary: '프로젝트 설명',
      teamName: '사자팀',
      startDate: '2026-07-01',
      endDate: '2026-08-31',
      banner: '최우수상',
      images: [],
      links: [
        { platform: 'GITHUB', url: 'https://github.com/likelion' },
        { platform: 'WEB', url: 'https://likelion.example.com' },
      ],
      members: [
        { name: '김기획', part: '기획' },
        { name: '이디자', part: '디자인' },
        { name: '박프론', part: '프론트엔드' },
        { name: '최백엔', part: '백엔드' },
        { name: '정데이', part: '데이터' },
        { name: '한데이', part: '데이터' },
        { name: '오무명', part: '기타' },
      ],
    });
  });

  it('주소가 빈 링크 행은 빼고 앞뒤 공백을 지우며, 빈 배너와 이름 없는 추가 파트를 정리한다', () => {
    const values = {
      ...toProjectFormValues(undefined),
      banner: '',
      extraParts: [{ id: 2, name: '', members: ['홍길동'] }],
      linkRows: [
        { id: 3, type: 'Behance', url: '  https://behance.net/likelion  ' },
        { id: 4, type: 'Web', url: '   ' },
      ],
    };
    const payload = toProjectPayload(values, 1);
    expect(payload?.banner).toBeUndefined();
    expect(payload?.members).toEqual([{ name: '홍길동', part: '기타' }]);
    expect(payload?.links).toEqual([{ platform: 'BEHANCE', url: 'https://behance.net/likelion' }]);
  });

  it('알 수 없는 카테고리면 보내지 않는다', () => {
    expect(toProjectPayload({ ...toProjectFormValues(undefined), category: '없는 구분' }, 1)).toBeNull();
  });
});
