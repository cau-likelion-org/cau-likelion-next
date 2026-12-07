import { describe, expect, it } from 'vitest';

import { getProjectIds, sortArchivingListDesc } from './archiving';

describe('sortArchivingListDesc', () => {
  it('기수를 문자열이 아닌 숫자 기준 내림차순으로 정렬한다', () => {
    const sorted = sortArchivingListDesc({ '9': [], '14': [], '10': [] });
    expect(sorted.map(([generation]) => generation)).toEqual(['14', '10', '9']);
  });
});

describe('getProjectIds', () => {
  it('기수별로 묶인 모든 프로젝트의 id를 문자열로 모은다', () => {
    const projects = { '13': [{ id: 1 }, { id: 2 }], '14': [{ id: 7 }] } as unknown as Parameters<
      typeof getProjectIds
    >[0];

    expect(getProjectIds(projects)).toEqual(['1', '2', '7']);
  });
});
