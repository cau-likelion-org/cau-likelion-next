import { ApplicantSubmitStatus, ApplicationResult } from 'src/apis/recruitmentAdmin';

export const SUBMIT_STATUS_LABEL: Record<ApplicantSubmitStatus, string> = {
  IN_PROGRESS: '작성 중',
  SUBMITTED: '정상 제출',
  LATE_SUBMITTED: '지각 제출',
  NOT_SUBMITTED: '미제출',
};

export const APPLICATION_RESULT_LABEL: Record<ApplicationResult, string> = {
  PASS: '합격',
  FAIL: '불합격',
  HOLD: '보류',
};
