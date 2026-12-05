import { useState } from 'react';

export const ALL = '전체';

interface FilterableApplicant {
  name: string;
  part?: string | null;
}

interface ApplicantFilterOptions<T> {
  pageSize: number;
  getStatusLabel: (applicant: T) => string;
  getStudentNumber: (applicant: T) => string | null | undefined;
  getResultLabels: (applicant: T) => string[];
}

const useApplicantFilter = <T extends FilterableApplicant>(
  applicants: T[],
  { pageSize, getStatusLabel, getStudentNumber, getResultLabels }: ApplicantFilterOptions<T>,
) => {
  const [statusFilter, setStatusFilter] = useState(ALL);
  const [partFilter, setPartFilter] = useState(ALL);
  const [resultFilter, setResultFilter] = useState(ALL);
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);

  const trimmedKeyword = keyword.trim();
  const filtered = applicants.filter((applicant) => {
    if (statusFilter !== ALL && getStatusLabel(applicant) !== statusFilter) return false;
    if (partFilter !== ALL && applicant.part !== partFilter) return false;
    if (resultFilter !== ALL && !getResultLabels(applicant).includes(resultFilter)) return false;
    if (
      trimmedKeyword &&
      !applicant.name.includes(trimmedKeyword) &&
      !getStudentNumber(applicant)?.includes(trimmedKeyword)
    )
      return false;
    return true;
  });
  const totalPage = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPage);
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const withPageReset = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };

  return {
    statusFilter,
    partFilter,
    resultFilter,
    keyword,
    changeStatusFilter: withPageReset(setStatusFilter),
    changePartFilter: withPageReset(setPartFilter),
    changeResultFilter: withPageReset(setResultFilter),
    changeKeyword: withPageReset(setKeyword),
    filtered,
    pageItems,
    currentPage,
    totalPage,
    setPage,
  };
};

export default useApplicantFilter;
