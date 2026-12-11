import {
  ApplicantResultFilter,
  ApplicantSubmitStatus,
  ApplicantSummaryResponse,
  ApplicationResult,
} from 'src/apis/recruitmentAdmin';

export const SUBMIT_STATUS_LABEL: Record<ApplicantSubmitStatus, string> = {
  IN_PROGRESS: '작성 중',
  SUBMITTED: '정상 제출',
  LATE_SUBMITTED: '지각 제출',
  NOT_SUBMITTED: '미제출',
};

export const APPLICATION_RESULT_LABEL: Record<ApplicationResult, string> = {
  PASS: '합격',
  FAIL: '불합격',
};

export const toApplicationResultLabel = (result: ApplicationResult | null) =>
  result ? APPLICATION_RESULT_LABEL[result] : undefined;

export const RESULT_FILTER_LABEL: Record<ApplicantResultFilter, string> = {
  DOCUMENT_FAIL: '서류 탈락',
  DOCUMENT_PASS: '서류 합격',
  FINAL_FAIL: '최종 탈락',
  FINAL_PASS: '최종 합격',
};

// 서류 합격자는 최종 결과가 나와도 서류 합격에 남고, 미입력은 어느 값에도 걸리지 않는다
export const getResultFilters = ({
  documentResult,
  finalResult,
}: Pick<ApplicantSummaryResponse, 'documentResult' | 'finalResult'>) => {
  const filters: ApplicantResultFilter[] = [];
  if (documentResult === 'FAIL') filters.push('DOCUMENT_FAIL');
  if (documentResult === 'PASS') filters.push('DOCUMENT_PASS');
  if (finalResult === 'FAIL') filters.push('FINAL_FAIL');
  if (finalResult === 'PASS') filters.push('FINAL_PASS');
  return filters;
};
