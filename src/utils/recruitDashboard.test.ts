import { describe, expect, it } from 'vitest';

import { formatRatio } from './recruitDashboard';

describe('formatRatio', () => {
  it('N : 1 형태로 소수점 한 자리까지, 0으로 끝나면 정수로 표시한다', () => {
    expect(formatRatio(1.73)).toBe('1.7 : 1');
    expect(formatRatio(2)).toBe('2 : 1');
    expect(formatRatio(null)).toBe('-');
  });
});
