import axios from 'axios';
import { IToken } from 'src/store/useTokenStore';
import { url } from '.';
import { InterviewTimesByDate } from '@utils/interviewTimes';
import { getAuthAxios } from './authAxios';

export interface AvailablePart {
  id: number;
  name: string;
}

export interface RecruitmentSubscribeRequest {
  email: string;
  name: string;
  interestPartIds: number[];
}

export interface RecruitmentSubscriberResponse {
  id: number;
  email: string;
  name: string;
  interestParts: AvailablePart[];
  registeredAt: string;
}

export const getAvailableParts = () => {
  return axios.get<AvailablePart[]>(`${url}/api/recruitment/subscribers/available-parts`).then((res) => res.data);
};

export const subscribeRecruitment = (payload: RecruitmentSubscribeRequest) => {
  return axios
    .post<RecruitmentSubscriberResponse>(`${url}/api/recruitment/subscribers`, payload)
    .then((res) => res.data);
};

export interface RoundFaqResponse {
  id: number;
  question: string;
  answer: string;
  displayOrder: number;
}

// 회차만 만들고 모집공고를 아직 등록하지 않았으면 일정이 null로 온다
export interface RoundNoticeResponse {
  roundId: number;
  startDate: string | null;
  deadLine: string | null;
  documentResultDate: string | null;
  interviewStartDate: string | null;
  interviewDeadLine: string | null;
  otDate: string | null;
  faqs: RoundFaqResponse[];
}

export const getCurrentRoundNotice = async () => {
  try {
    const { data } = await axios.get<RoundNoticeResponse>(`${url}/api/recruitment/rounds/current`);
    return data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
};

export type EmailVerificationPurpose = 'SIGNUP' | 'PASSWORD_RESET';

export const sendEmailVerification = (payload: { email: string; purpose: EmailVerificationPurpose }) => {
  return axios
    .post<{ expiresAt: string }>(`${url}/api/recruitment/email-verifications`, payload)
    .then((res) => res.data);
};

export const confirmEmailVerification = (payload: {
  email: string;
  purpose: EmailVerificationPurpose;
  code: string;
}) => {
  return axios
    .post<{ verificationToken: string }>(`${url}/api/recruitment/email-verifications/confirm`, payload)
    .then((res) => res.data);
};

export interface ApplicantSignupRequest {
  name: string;
  phone: string;
  email: string;
  password: string;
  privacyAgreed: boolean;
  verificationToken: string;
}

export const signupApplicant = (payload: ApplicantSignupRequest) => {
  return axios.post<{ accessToken: string }>(`${url}/api/recruitment/applicants`, payload).then((res) => res.data);
};

export interface ApplicantProfile {
  name: string;
  phone: string;
  email: string;
}

export interface MyApplicationResponse {
  submitted: boolean;
  submitAt: string | null;
  part: string | null;
  applyOpen: boolean;
}

const withApplicantToken = (accessToken: string) => ({ headers: { Authorization: `Bearer ${accessToken}` } });

export const loginApplicant = (payload: { email: string; password: string }) => {
  return axios
    .post<{ accessToken: string }>(`${url}/api/recruitment/applicants/login`, payload)
    .then((res) => res.data);
};

export const getApplicantMe = (accessToken: string) => {
  return axios
    .get<ApplicantProfile>(`${url}/api/recruitment/applicants/me`, withApplicantToken(accessToken))
    .then((res) => res.data);
};

export const getMyApplication = (accessToken: string) => {
  return axios
    .get<MyApplicationResponse>(`${url}/api/recruitment/applications/me`, withApplicantToken(accessToken))
    .then((res) => res.data);
};

export interface FormOptionItem {
  value: string;
  label: string;
}

export interface ApplyFormOptionsResponse {
  grades: FormOptionItem[];
  enrollments: FormOptionItem[];
  sources: FormOptionItem[];
  parts: { id: number; part: string }[];
}

export const getApplyFormOptions = () => {
  return axios
    .get<ApplyFormOptionsResponse>(`${url}/api/recruitment/applications/form-options`)
    .then((res) => res.data);
};

export const getInterviewTimes = () => {
  return axios.get<InterviewTimesByDate[]>(`${url}/api/recruitment/interview-times`).then((res) => res.data);
};

export const checkStudentNumber = (accessToken: string, studentNumber: string) => {
  return axios
    .post<{ exists: boolean }>(
      `${url}/api/recruitment/applications/student-number/check`,
      { studentNumber },
      withApplicantToken(accessToken),
    )
    .then((res) => res.data);
};

export type QuestionType = 'LONG_TEXT' | 'LINK' | 'FILE' | 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE';

export interface QuestionResponse {
  id: number;
  type: QuestionType;
  question: string;
  detail: string | null;
  required: boolean;
  charLimit: number | null;
  options: { id: number; label: string }[] | null;
}

export const getPartQuestions = (roundPartId: number) => {
  return axios
    .get<QuestionResponse[]>(`${url}/api/recruitment/questions`, { params: { roundPartId } })
    .then((res) => res.data);
};

export const resetApplicantPassword = (payload: { verificationToken: string; newPassword: string }) => {
  return axios.post(`${url}/api/recruitment/applicants/password-reset`, payload);
};

// 관리자: 모집 설정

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

// 관리자: 지원자 관리

export type ApplicantSubmitStatus = 'IN_PROGRESS' | 'NOT_SUBMITTED' | 'SUBMITTED' | 'LATE_SUBMITTED';
export type ApplicationResult = 'PASS' | 'FAIL' | 'HOLD';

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

export const getApplicants = (token: IToken) => {
  return getAuthAxios(token)
    .get<ApplicantSummaryResponse[]>('/api/recruitment/applicants')
    .then((res) => res.data);
};

export const getApplicantDetail = (applicantId: number, token: IToken) => {
  return getAuthAxios(token)
    .get<ApplicantDetailResponse>(`/api/recruitment/applicants/${applicantId}`)
    .then((res) => res.data);
};

export const updateApplicantProfile = (applicantId: number, profile: ApplicantProfileUpdateRequest, token: IToken) => {
  return getAuthAxios(token).put(`/api/recruitment/applicants/${applicantId}`, profile);
};

export const deleteApplicant = (applicantId: number, token: IToken) => {
  return getAuthAxios(token).delete(`/api/recruitment/applicants/${applicantId}`);
};

// 관리자: 대시보드

export interface RoundSummaryResponse {
  id: number;
  name: string;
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

// 관리자: 사전 알림 신청자 명단 / 발송 현황

export type RecruitmentTextStatus = 'SCHEDULED' | 'SENT' | 'CANCELLED';
export type RecipientStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export interface RecipientResponse {
  email: string;
  status: RecipientStatus;
}

export interface RecruitmentTextResponse {
  id: number;
  title: string;
  content: string;
  scheduledSendAt: string | null; // 취소된 공고는 null
  createdAt: string;
  targetCount: number;
  successCount: number;
  failedCount: number;
  recipients: RecipientResponse[];
  status: RecruitmentTextStatus;
}

export interface RecruitmentTextRequest {
  title: string;
  content: string;
  scheduledSendAt?: string;
  subscriberIds: number[];
}

export const getSubscribers = (interestPartName: string | undefined, token: IToken) => {
  const authAxios = getAuthAxios(token);
  return authAxios
    .get<RecruitmentSubscriberResponse[]>('/api/recruitment/subscribers', { params: { interestPartName } })
    .then((res) => res.data);
};

export const getSubscriberInterestParts = (token: IToken) => {
  const authAxios = getAuthAxios(token);
  return authAxios.get<string[]>('/api/recruitment/subscribers/interest-parts').then((res) => res.data);
};

export const getRecruitmentTexts = (token: IToken) => {
  const authAxios = getAuthAxios(token);
  return authAxios.get<RecruitmentTextResponse[]>('/api/recruitment/texts').then((res) => res.data);
};

export const getRecruitmentText = (id: number, token: IToken) => {
  const authAxios = getAuthAxios(token);
  return authAxios.get<RecruitmentTextResponse>(`/api/recruitment/texts/${id}`).then((res) => res.data);
};

export const createRecruitmentText = (form: RecruitmentTextRequest, token: IToken) => {
  const authAxios = getAuthAxios(token);
  return authAxios.post<RecruitmentTextResponse>('/api/recruitment/texts', form).then((res) => res.data);
};

export const updateRecruitmentText = (id: number, form: RecruitmentTextRequest, token: IToken) => {
  const authAxios = getAuthAxios(token);
  return authAxios.put<RecruitmentTextResponse>(`/api/recruitment/texts/${id}`, form).then((res) => res.data);
};

export const cancelRecruitmentText = (id: number, token: IToken) => {
  const authAxios = getAuthAxios(token);
  return authAxios.post(`/api/recruitment/texts/${id}/cancel`);
};

export const resendRecruitmentText = (id: number, token: IToken) => {
  const authAxios = getAuthAxios(token);
  return authAxios.post(`/api/recruitment/texts/${id}/resend`);
};
