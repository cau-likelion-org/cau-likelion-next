import { ApplicantResultFilter, ApplicantSubmitStatus, ApplicationResult } from 'src/apis/recruitmentAdmin';

export const ALL = '전체';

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
