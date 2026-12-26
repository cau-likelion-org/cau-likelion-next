import { describe, expect, it } from 'vitest';

import { toApplicationResultLabel } from './applicantStatus';

describe('toApplicationResultLabel', () => {
  it('합격·불합격을 표시하고 미입력은 표시하지 않는다', () => {
    expect(toApplicationResultLabel('PASS')).toBe('합격');
    expect(toApplicationResultLabel('FAIL')).toBe('불합격');
    expect(toApplicationResultLabel(null)).toBeUndefined();
  });
});
