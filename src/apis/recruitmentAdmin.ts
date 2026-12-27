import axios from 'axios';
import { AuthTokens } from 'src/store/useTokenStore';
import { InterviewTimesByDate } from '@utils/interviewTimes';
import { getAuthAxios } from './authAxios';
import { fetchAllPages, PageResponse } from './pagination';
import { QuestionResponse, QuestionType, RoundNoticeResponse } from './recruitment';

export const ROUND_PARTS_QUERY_KEY = ['recruitRoundParts'];

export interface RoundPartHeadCount {
  partId: number;
  partName: string;
  roundPartId: number | null;
  headCount: number | null;
}

export interface RoundPartsResponse {
  generation: number;
  roundId: number;
  parts: RoundPartHeadCount[];
}

// 회차가 없거나 회차에 기수가 연결되지 않았으면 null
export const getRoundParts = async (token: AuthTokens, roundId?: number) => {
  try {
    const { data } = await getAuthAxios(token).get<RoundPartsResponse>('/api/recruitment/round-parts', {
      params: { roundId },
    });
    return data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
};

export interface PartHeadCountItem {
  partId: number;
  headCount: number;
}

export const createRoundParts = (parts: PartHeadCountItem[], token: AuthTokens) => {
  return getAuthAxios(token).post<RoundPartsResponse>('/api/recruitment/round-parts', { parts });
};

export const updateRoundParts = (parts: PartHeadCountItem[], token: AuthTokens) => {
  return getAuthAxios(token).patch<RoundPartsResponse>('/api/recruitment/round-parts', { parts });
};

export type RoundNoticeDateKey =
  'applyStartAt' | 'applyEndAt' | 'documentResultAt' | 'interviewStartAt' | 'interviewEndAt' | 'finalResultAt' | 'otAt';

export type RoundNoticeVisibilityKey =
  'documentResultVisible' | 'interviewVisible' | 'finalResultVisible' | 'otVisible';

// 서류 접수 시작·마감만 항상 필수이고, 나머지 일정은 노출을 켰을 때만 필수다
export type RoundNoticeRequest = Record<'applyStartAt' | 'applyEndAt', string> &
  Partial<Record<RoundNoticeDateKey, string>> &
  Record<RoundNoticeVisibilityKey, boolean> & {
    faqs: { question: string; answer: string }[];
  };

export const createRoundNotice = (notice: RoundNoticeRequest, token: AuthTokens) => {
  return getAuthAxios(token).post<RoundNoticeResponse>('/api/recruitment/rounds', notice);
};

export const updateRoundNotice = (roundId: number, notice: RoundNoticeRequest, token: AuthTokens) => {
  return getAuthAxios(token).put<RoundNoticeResponse>(`/api/recruitment/rounds/${roundId}`, notice);
};

export interface InterviewTimeSettingRequest {
  startDate: string;
  endDate: string;
  dailyStartTime: string;
  dailyEndTime: string;
  slotHours: number;
}

// 설정 전이면 설정값이 null이다
export type InterviewTimeSettingResponse = {
  [Key in keyof InterviewTimeSettingRequest]: InterviewTimeSettingRequest[Key] | null;
} & {
  editable: boolean;
};

export const getInterviewTimeSetting = (token: AuthTokens) => {
  return getAuthAxios(token)
    .get<InterviewTimeSettingResponse>('/api/recruitment/interview-times/settings')
    .then((res) => res.data);
};

export const saveInterviewTimeSetting = (setting: InterviewTimeSettingRequest, token: AuthTokens) => {
  return getAuthAxios(token).put<InterviewTimeSettingResponse>('/api/recruitment/interview-times/settings', setting);
};

export interface QuestionSaveRequest {
  type: QuestionType;
  question: string;
  detail?: string;
  required: boolean;
  charLimit?: number;
  options?: string[];
}

// 파트의 문항을 보낸 목록으로 통째로 바꾼다 (배열 순서 = 노출 순서, 한 트랜잭션)
export const saveQuestions = (roundPartId: number, questions: QuestionSaveRequest[], token: AuthTokens) => {
  return getAuthAxios(token)
    .put<QuestionResponse[]>('/api/recruitment/questions', { questions }, { params: { roundPartId } })
    .then((res) => res.data);
};

export type ApplicantSubmitStatus = 'IN_PROGRESS' | 'NOT_SUBMITTED' | 'SUBMITTED' | 'LATE_SUBMITTED';
export type ApplicationResult = 'PASS' | 'FAIL';
export type ApplicantResultFilter = 'DOCUMENT_FAIL' | 'DOCUMENT_PASS' | 'FINAL_FAIL' | 'FINAL_PASS';

// 지원서를 내기 전(작성 중·미제출)이면 지원서 정보가 null이고, 결과는 입력 전이면 null이다
export interface ApplicantSummaryResponse {
  applicantId: number;
  applicationId: number | null;
  name: string;
  studentNumber: string | null;
  department: string | null;
  roundPartId: number | null;
  part: string | null;
  email: string;
  phone: string;
  submitStatus: ApplicantSubmitStatus;
  submittedAt: string | null;
  documentResult: ApplicationResult | null;
  finalResult: ApplicationResult | null;
  fixedInterviewDate: string | null;
  fixedInterviewSpot: string | null;
}

export interface ApplicantAnswerResponse {
  questionId: number;
  type: QuestionType;
  question: string;
  detail: string | null;
  required: boolean;
  answer: string | null;
  fileName: string | null;
  fileSize: number | null;
  selectedOptions: { id: number; label: string }[];
}

export interface ApplicantDetailResponse {
  applicantId: number;
  applicationId: number;
  submittedAt: string;
  name: string;
  phone: string;
  email: string;
  studentNumber: string;
  department: string;
  grade: string;
  semester: number;
  enrollment: string;
  source: string;
  roundPartId: number;
  part: string;
  capInfo: string | null;
  capInfoFileName: string | null;
  interviewTimes: InterviewTimesByDate[];
  answers: ApplicantAnswerResponse[];
}

export interface ApplicantProfileUpdateRequest {
  name: string;
  phone: string;
  email: string;
}

// roundId를 빼면 현재 회차를 조회한다. 지난 회차는 보관 기간이 지난 지원자가 파기돼 있을 수 있다
export const APPLICANTS_QUERY_KEY = ['recruitApplicants'];

export const getApplicants = (token: AuthTokens, roundId?: number) => {
  return fetchAllPages((page) =>
    getAuthAxios(token).get<PageResponse<ApplicantSummaryResponse>>('/api/recruitment/applicants', {
      params: { roundId, ...page },
    }),
  );
};

export type ApplicantResultQuery = ApplicantResultFilter | 'DOCUMENT_NOT_ENTERED' | 'FINAL_NOT_ENTERED';

export interface ApplicantPageParams {
  roundId?: number;
  submitStatus?: ApplicantSubmitStatus[];
  roundPartId?: number;
  result?: ApplicantResultQuery;
  keyword?: string;
  page: number;
  size?: number;
}

// 여러 값을 받는 필터는 submitStatus=A&submitStatus=B 형식이어야 서버가 읽는다
export const getApplicantPage = (params: ApplicantPageParams, token: AuthTokens) => {
  return getAuthAxios(token)
    .get<PageResponse<ApplicantSummaryResponse>>('/api/recruitment/applicants', {
      params,
      paramsSerializer: { indexes: null },
    })
    .then((res) => res.data);
};

export const APPLICANT_QUERY_KEY = ['recruitApplicant'];

export const getApplicantDetail = (applicantId: number, token: AuthTokens, roundId?: number) => {
  return getAuthAxios(token)
    .get<ApplicantDetailResponse>(`/api/recruitment/applicants/${applicantId}`, { params: { roundId } })
    .then((res) => res.data);
};

export interface ApplicantExportParams {
  roundId?: number;
  submitStatus?: ApplicantSubmitStatus;
  roundPartId?: number;
  result?: ApplicantResultFilter;
  keyword?: string;
}

// 목록 필터를 건 그대로, 지원서를 낸 지원자만 CSV로 받는다
export const exportApplicants = (params: ApplicantExportParams, token: AuthTokens) => {
  return getAuthAxios(token)
    .get<Blob>('/api/recruitment/applicants/export', { params, responseType: 'blob' })
    .then((res) => res.data);
};

export const updateApplicantProfile = (
  applicantId: number,
  profile: ApplicantProfileUpdateRequest,
  token: AuthTokens,
) => {
  return getAuthAxios(token).put(`/api/recruitment/applicants/${applicantId}`, profile);
};

export const deleteApplicant = (applicantId: number, token: AuthTokens) => {
  return getAuthAxios(token).delete(`/api/recruitment/applicants/${applicantId}`);
};

// hasApplicantData: 지원자가 1명이라도 남아 있는지 (보관 기간이 지나 모두 파기됐으면 false)
export interface RoundSummaryResponse {
  id: number;
  name: string;
  hasApplicantData: boolean;
}

export interface DashboardEnumCount {
  value: string;
  label: string;
  count: number;
}

export interface DepartmentRate {
  name: string;
  rate: number | null;
}

// 비율은 소수 둘째 자리 반올림 값이고, 아랫값이 0이면 null이다
export interface DashboardResponse {
  roundId: number;
  roundName: string;
  snapshot: boolean;
  summary: { totalApplicants: number; competitionRate: number | null; conversionRate: number | null };
  stages: {
    identified: number;
    submitted: number;
    notSubmitted: number;
    late: number;
    documentPassed: number;
    documentFailed: number;
    finalPassed: number;
    finalFailed: number;
  };
  dailySubmissions: { startDate: string | null; endDate: string | null; items: { date: string; count: number }[] };
  departments: { all: DepartmentRate[]; byPart: Record<string, DepartmentRate[]> };
  grades: DashboardEnumCount[];
  enrollments: DashboardEnumCount[];
  sources: DashboardEnumCount[];
}

export const ROUNDS_QUERY_KEY = ['recruitRounds'];

export const getRounds = (token: AuthTokens) => {
  return getAuthAxios(token)
    .get<RoundSummaryResponse[]>('/api/recruitment/rounds')
    .then((res) => res.data);
};

export const getDashboard = (roundId: number, token: AuthTokens) => {
  return getAuthAxios(token)
    .get<DashboardResponse>('/api/recruitment/dashboard', { params: { roundId } })
    .then((res) => res.data);
};

export type ResultStage = 'DOCUMENT' | 'FINAL';
export type ResultPublishStatus = 'INPUTTING' | 'RESERVED' | 'PUBLISHED';
export type ResultTemplateType = 'DOCUMENT_PASS' | 'DOCUMENT_FAIL' | 'FINAL_PASS' | 'FINAL_FAIL';

const RESULT_STAGE_PATH: Record<ResultStage, string> = { DOCUMENT: 'document', FINAL: 'final' };

// 면접 결과는 서류 합격자만 입력할 수 있다
export const saveApplicantResults = (
  stage: ResultStage,
  request: { applicationIds: number[]; result: ApplicationResult },
  token: AuthTokens,
) => {
  return getAuthAxios(token).patch(`/api/recruitment/results/${RESULT_STAGE_PATH[stage]}`, request);
};

export interface InterviewInfoResponse {
  applicationId: number;
  name: string;
  part: string | null;
  interviewTimes: InterviewTimesByDate[];
  fixedInterviewDate: string | null;
  fixedInterviewSpot: string | null;
}

export interface InterviewInfoPageResponse extends PageResponse<InterviewInfoResponse> {
  notEnteredCount: number;
}

export const getInterviewInfoPage = (page: number, token: AuthTokens) => {
  return getAuthAxios(token)
    .get<InterviewInfoPageResponse>('/api/recruitment/results/interview', { params: { page } })
    .then((res) => res.data);
};

export interface InterviewScheduleWarning {
  type: 'OUT_OF_AVAILABLE_TIME' | 'DUPLICATE_SCHEDULE';
  message: string;
}

// 저장은 경고가 있어도 끝난 상태로 오고, 경고는 안내용이다
export const saveInterviewSchedule = (
  applicationId: number,
  request: { fixedInterviewDate: string; fixedInterviewSpot?: string },
  token: AuthTokens,
) => {
  return getAuthAxios(token)
    .put<{ warnings: InterviewScheduleWarning[] }>(`/api/recruitment/results/${applicationId}/interview`, request)
    .then((res) => res.data);
};

export interface ResultPublishResponse {
  status: ResultPublishStatus;
  publishAt: string | null;
  resultCheckEndAt: string | null;
  reservable: boolean;
  cancellable: boolean;
  conditions: { type: string; label: string; satisfied: boolean; achieved: number; total: number }[];
}

export const getResultPublish = (stage: ResultStage, token: AuthTokens) => {
  return getAuthAxios(token)
    .get<ResultPublishResponse>(`/api/recruitment/result-publish/${RESULT_STAGE_PATH[stage]}`)
    .then((res) => res.data);
};

// 최종 결과는 결과 확인 종료일을 함께 정한다
export const reserveResultPublish = (
  stage: ResultStage,
  request: { publishAt: string; resultCheckEndAt?: string },
  token: AuthTokens,
) => {
  return getAuthAxios(token).put(`/api/recruitment/result-publish/${RESULT_STAGE_PATH[stage]}`, request);
};

export const cancelResultPublish = (stage: ResultStage, token: AuthTokens) => {
  return getAuthAxios(token).delete(`/api/recruitment/result-publish/${RESULT_STAGE_PATH[stage]}`);
};

// 한 번도 저장하지 않았으면 기본 문구가 usingDefault=true로 온다
export interface ResultTemplateResponse {
  type: ResultTemplateType;
  label: string;
  text: string;
  usingDefault: boolean;
}

export const getResultTemplate = (type: ResultTemplateType, token: AuthTokens) => {
  return getAuthAxios(token)
    .get<ResultTemplateResponse>(`/api/recruitment/result-templates/${type}`)
    .then((res) => res.data);
};

export const saveResultTemplate = (type: ResultTemplateType, text: string, token: AuthTokens) => {
  return getAuthAxios(token).put(`/api/recruitment/result-templates/${type}`, { text });
};
