// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ApplicantSummaryResponse } from 'src/apis/recruitmentAdmin';

import { SUBMIT_STATUS_LABEL } from './applicantStatus';
import useApplicantFilter from './useApplicantFilter';

const applicant = (id: number, overrides: Partial<ApplicantSummaryResponse>) =>
  ({
    applicantId: id,
    name: `지원자${id}`,
    studentNumber: `2024000${id}`,
    part: '기획',
    submitStatus: 'SUBMITTED',
    ...overrides,
  }) as ApplicantSummaryResponse;

const APPLICANTS = [
  applicant(1, { name: '김멋사', part: '기획' }),
  applicant(2, { name: '이사자', part: '디자인', submitStatus: 'LATE_SUBMITTED' }),
  applicant(3, { name: '박사자', part: '기획', studentNumber: '20249999' }),
];

const RESULT_LABELS: Record<number, string[]> = { 1: ['서류 합격', '최종 합격'], 2: ['서류 탈락'] };

const ACCESSORS = {
  getStatusLabel: (target: ApplicantSummaryResponse) => SUBMIT_STATUS_LABEL[target.submitStatus],
  getStudentNumber: (target: ApplicantSummaryResponse) => target.studentNumber,
};

const render = (pageSize = 10) =>
  renderHook(() =>
    useApplicantFilter(APPLICANTS, {
      pageSize,
      ...ACCESSORS,
      getResultLabels: (target) => RESULT_LABELS[target.applicantId] ?? [],
    }),
  );

describe('useApplicantFilter', () => {
  afterEach(cleanup);

  it('제출 상태·파트·결과로 거른다', () => {
    const { result } = render();

    act(() => result.current.changeStatusFilter('지각 제출'));
    expect(result.current.filtered.map((item) => item.applicantId)).toEqual([2]);

    act(() => result.current.changeStatusFilter('전체'));
    act(() => result.current.changePartFilter('기획'));
    expect(result.current.filtered.map((item) => item.applicantId)).toEqual([1, 3]);

    act(() => result.current.changeResultFilter('서류 합격'));
    expect(result.current.filtered.map((item) => item.applicantId)).toEqual([1]);
  });

  it('결과가 없는 지원자는 결과 필터에 걸리지 않는다', () => {
    const { result } = render();

    act(() => result.current.changeResultFilter('서류 합격'));

    expect(result.current.filtered.map((item) => item.applicantId)).toEqual([1]);
  });

  it('결과 라벨이 여러 개면 그중 하나만 맞아도 통과한다', () => {
    const { result } = render();

    act(() => result.current.changeResultFilter('최종 합격'));

    expect(result.current.filtered.map((item) => item.applicantId)).toEqual([1]);
  });

  it('이름이나 학번으로 검색하고 앞뒤 공백은 무시한다', () => {
    const { result } = render();

    act(() => result.current.changeKeyword(' 사자 '));
    expect(result.current.filtered.map((item) => item.applicantId)).toEqual([2, 3]);

    act(() => result.current.changeKeyword('9999'));
    expect(result.current.filtered.map((item) => item.applicantId)).toEqual([3]);
  });

  it('페이지 크기만큼 나누고, 필터를 바꾸면 첫 페이지로 돌아간다', () => {
    const { result } = render(2);
    expect(result.current.totalPage).toBe(2);

    act(() => result.current.setPage(2));
    expect(result.current.pageItems.map((item) => item.applicantId)).toEqual([3]);

    act(() => result.current.changePartFilter('디자인'));
    expect(result.current.currentPage).toBe(1);
    expect(result.current.pageItems.map((item) => item.applicantId)).toEqual([2]);
  });

  it('지원자 목록이 줄어 보던 페이지가 사라지면 마지막 페이지를 보여준다', () => {
    const { result, rerender } = renderHook(
      ({ applicants }) => useApplicantFilter(applicants, { pageSize: 1, ...ACCESSORS, getResultLabels: () => [] }),
      { initialProps: { applicants: APPLICANTS } },
    );

    act(() => result.current.setPage(3));
    rerender({ applicants: APPLICANTS.slice(0, 2) });

    expect(result.current.currentPage).toBe(2);
    expect(result.current.pageItems.map((item) => item.applicantId)).toEqual([2]);
  });
});
