import { describe, expect, it } from 'vitest';

import { getResultFilters, toApplicationResultLabel } from './applicantStatus';

describe('getResultFilters', () => {
  it('서류 합격자는 최종 결과가 나와도 서류 합격에 포함된다', () => {
    expect(getResultFilters({ documentResult: 'PASS', finalResult: 'PASS' })).toEqual(['DOCUMENT_PASS', 'FINAL_PASS']);
    expect(getResultFilters({ documentResult: 'PASS', finalResult: 'FAIL' })).toEqual(['DOCUMENT_PASS', 'FINAL_FAIL']);
  });

  it('서류 탈락자는 서류 탈락에만 해당한다', () => {
    expect(getResultFilters({ documentResult: 'FAIL', finalResult: null })).toEqual(['DOCUMENT_FAIL']);
  });

  it('보류와 미입력은 어느 값에도 해당하지 않는다', () => {
    expect(getResultFilters({ documentResult: 'HOLD', finalResult: null })).toEqual([]);
    expect(getResultFilters({ documentResult: 'PASS', finalResult: 'HOLD' })).toEqual(['DOCUMENT_PASS']);
    expect(getResultFilters({ documentResult: null, finalResult: null })).toEqual([]);
  });
});

describe('toApplicationResultLabel', () => {
  it('합격·불합격만 표시하고 보류와 미입력은 표시하지 않는다', () => {
    expect(toApplicationResultLabel('PASS')).toBe('합격');
    expect(toApplicationResultLabel('FAIL')).toBe('불합격');
    expect(toApplicationResultLabel('HOLD')).toBeUndefined();
    expect(toApplicationResultLabel(null)).toBeUndefined();
  });
});
