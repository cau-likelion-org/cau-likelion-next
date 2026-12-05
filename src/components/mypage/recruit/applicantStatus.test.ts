import { describe, expect, it } from 'vitest';

import { getResultFilters } from './applicantStatus';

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
