import axios from 'axios';
import { IToken } from 'src/store/useTokenStore';
import { InterviewTimesByDate } from '@utils/interviewTimes';
import { getAuthAxios } from './authAxios';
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
export const getRoundParts = async (token: IToken) => {
  try {
    const { data } = await getAuthAxios(token).get<RoundPartsResponse>('/api/recruitment/round-parts');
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

export const createRoundParts = (parts: PartHeadCountItem[], token: IToken) => {
  return getAuthAxios(token).post<RoundPartsResponse>('/api/recruitment/round-parts', { parts });
};

export const updateRoundParts = (parts: PartHeadCountItem[], token: IToken) => {
  return getAuthAxios(token).patch<RoundPartsResponse>('/api/recruitment/round-parts', { parts });
};

export type RoundNoticeDateKey =
  'startDate' | 'deadLine' | 'documentResultDate' | 'interviewStartDate' | 'interviewDeadLine' | 'otDate';

export type RoundNoticeRequest = Record<RoundNoticeDateKey, string> & {
  faqs: { question: string; answer: string }[];
};

export const createRoundNotice = (notice: RoundNoticeRequest, token: IToken) => {
  return getAuthAxios(token).post<RoundNoticeResponse>('/api/recruitment/rounds', notice);
};

export const updateRoundNotice = (roundId: number, notice: RoundNoticeRequest, token: IToken) => {
  return getAuthAxios(token).put<RoundNoticeResponse>(`/api/recruitment/rounds/${roundId}`, notice);
};

export interface InterviewTimeSettingRequest {
  ableStartDate: string;
  ableEndDate: string;
  ableStartTime: string;
  ableEndTime: string;
  timeUnit: number;
}

// 설정 전이면 설정값이 null이다
export type InterviewTimeSettingResponse = {
  [Key in keyof InterviewTimeSettingRequest]: InterviewTimeSettingRequest[Key] | null;
} & {
  editable: boolean;
};

export const getInterviewTimeSetting = (token: IToken) => {
  return getAuthAxios(token)
    .get<InterviewTimeSettingResponse>('/api/recruitment/interview-times/settings')
    .then((res) => res.data);
};

export const saveInterviewTimeSetting = (setting: InterviewTimeSettingRequest, token: IToken) => {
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

export const createQuestion = (roundPartId: number, question: QuestionSaveRequest, token: IToken) => {
  return getAuthAxios(token)
    .post<QuestionResponse>('/api/recruitment/questions', question, { params: { roundPartId } })
    .then((res) => res.data);
};

export const updateQuestion = (questionId: number, question: QuestionSaveRequest, token: IToken) => {
  return getAuthAxios(token).put<QuestionResponse>(`/api/recruitment/questions/${questionId}`, question);
};

export const deleteQuestion = (questionId: number, token: IToken) => {
  return getAuthAxios(token).delete(`/api/recruitment/questions/${questionId}`);
};

export const reorderQuestions = (roundPartId: number, questionIds: number[], token: IToken) => {
  return getAuthAxios(token).patch<QuestionResponse[]>(
    '/api/recruitment/questions/order',
    { questionIds },
    { params: { roundPartId } },
  );
};

export type ApplicantSubmitStatus = 'IN_PROGRESS' | 'NOT_SUBMITTED' | 'SUBMITTED' | 'LATE_SUBMITTED';
export type ApplicationResult = 'PASS' | 'FAIL' | 'HOLD';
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
}

export interface ApplicantAnswerResponse {
  questionId: number;
  type: QuestionType;
  question: string;
  detail: string | null;
  required: boolean;
  answer: string | null;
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
  interviewTimes: InterviewTimesByDate[];
  answers: ApplicantAnswerResponse[];
}

export interface ApplicantProfileUpdateRequest {
  name: string;
  phone: string;
  email: string;
}

// roundId를 빼면 현재 회차를 조회한다. 지난 회차는 보관 기간이 지난 지원자가 파기돼 있을 수 있다
export const getApplicants = (token: IToken, roundId?: number) => {
  return getAuthAxios(token)
    .get<ApplicantSummaryResponse[]>('/api/recruitment/applicants', { params: { roundId } })
    .then((res) => res.data);
};

export const getApplicantDetail = (applicantId: number, token: IToken, roundId?: number) => {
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
export const exportApplicants = (params: ApplicantExportParams, token: IToken) => {
  return getAuthAxios(token)
    .get<Blob>('/api/recruitment/applicants/export', { params, responseType: 'blob' })
    .then((res) => res.data);
};

export const updateApplicantProfile = (applicantId: number, profile: ApplicantProfileUpdateRequest, token: IToken) => {
  return getAuthAxios(token).put(`/api/recruitment/applicants/${applicantId}`, profile);
};

export const deleteApplicant = (applicantId: number, token: IToken) => {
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

export const getRounds = (token: IToken) => {
  return getAuthAxios(token)
    .get<RoundSummaryResponse[]>('/api/recruitment/rounds')
    .then((res) => res.data);
};

export const getDashboard = (roundId: number, token: IToken) => {
  return getAuthAxios(token)
    .get<DashboardResponse>('/api/recruitment/dashboard', { params: { roundId } })
    .then((res) => res.data);
};
