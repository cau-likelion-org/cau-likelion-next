import axios from 'axios';
import { AuthTokens } from 'src/store/useTokenStore';
import useApplicantSessionStore from 'src/store/useApplicantSessionStore';
import { url } from '.';
import { InterviewTimesByDate } from '@utils/interviewTimes';
import { getAuthAxios } from './authAxios';
import { fetchAllPages, PageResponse } from './pagination';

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

// 회차만 만들고 모집공고를 아직 등록하지 않았으면 일정이 null로 온다.
// 노출이 꺼진 일정(...Visible=false)도 날짜가 null일 수 있다
export interface RoundNoticeResponse {
  roundId: number;
  roundName: string | null;
  current: boolean;
  generation: number | null;
  applyStartAt: string | null;
  applyEndAt: string | null;
  documentResultVisible: boolean;
  documentResultAt: string | null;
  interviewVisible: boolean;
  interviewStartAt: string | null;
  interviewEndAt: string | null;
  finalResultVisible: boolean;
  finalResultAt: string | null;
  resultCheckEndAt: string | null;
  otVisible: boolean;
  otAt: string | null;
  faqs: RoundFaqResponse[];
}

const getRoundNotice = async (path: 'current' | 'latest-notice') => {
  try {
    const { data } = await axios.get<RoundNoticeResponse>(`${url}/api/recruitment/rounds/${path}`);
    return data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
};

export const CURRENT_ROUND_NOTICE_QUERY_KEY = ['recruitNotice'];

export const getCurrentRoundNotice = () => getRoundNotice('current');

// 새 기수 회차만 만들고 공고를 아직 올리지 않았으면 이전 기수 공고를 current=false로 준다
export const getLatestRoundNotice = () => getRoundNotice('latest-notice');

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

// NEW: 이번 회차 계정 없음, IN_PROGRESS: 계정만 있고 제출 전, APPLIED: 제출 완료
export type ApplicantStatus = 'NEW' | 'IN_PROGRESS' | 'APPLIED';

export const getApplicantStatus = (verificationToken: string) => {
  return axios
    .post<{ status: ApplicantStatus }>(`${url}/api/recruitment/applicants/status`, { verificationToken })
    .then((res) => res.data.status);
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

export const isApplicantUnauthorizedError = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 401;

// 지원서 작성 중에 지원자 토큰이 만료되면 작성 화면에서 다시 로그인하도록 안내한다
const expireOnUnauthorized = (error: unknown): never => {
  if (isApplicantUnauthorizedError(error)) useApplicantSessionStore.getState().expireSession();
  throw error;
};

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

export const APPLY_FORM_OPTIONS_QUERY_KEY = ['applyFormOptions'];

export const getApplyFormOptions = () => {
  return axios
    .get<ApplyFormOptionsResponse>(`${url}/api/recruitment/applications/form-options`)
    .then((res) => res.data);
};

export const INTERVIEW_TIMES_QUERY_KEY = ['interviewTimes'];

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
    .then((res) => res.data)
    .catch(expireOnUnauthorized);
};

export type ApplicantFileType = 'CAPTURE' | 'PORTFOLIO';

interface UploadUrlResponse {
  key: string;
  uploadUrl: string;
  contentType: string;
}

// 서버가 발급한 주소로 S3에 바로 올리고, 제출 때 보낼 파일 key를 돌려준다
export const uploadApplicantFile = async (accessToken: string, type: ApplicantFileType, file: File) => {
  const { data } = await axios
    .post<UploadUrlResponse>(
      `${url}/api/recruitment/uploads/presign`,
      { type, fileName: file.name, contentType: file.type, size: file.size },
      withApplicantToken(accessToken),
    )
    .catch(expireOnUnauthorized);
  await axios.put(data.uploadUrl, file, { headers: { 'Content-Type': data.contentType } });
  return data.key;
};

export interface ApplicationAnswerRequest {
  questionId: number;
  answer?: string;
  optionIds?: number[];
}

// 선택지 값(grade·enrollment·source)은 form-options의 value를 보낸다. capInfo는 업로드한 포탈 캡처 파일 key다
export interface ApplicationBasicRequest {
  roundPartId: number;
  studentNumber: string;
  department: string;
  grade: string;
  semester: number;
  enrollment: string;
  capInfo: string;
  source: string;
  interviewTimeIds: number[];
}

export const submitApplication = (
  accessToken: string,
  request: ApplicationBasicRequest & { answers: ApplicationAnswerRequest[] },
) => {
  return axios
    .post<{ submitAt: string; part: string }>(
      `${url}/api/recruitment/applications`,
      request,
      withApplicantToken(accessToken),
    )
    .then((res) => res.data)
    .catch(expireOnUnauthorized);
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

export const PART_QUESTIONS_QUERY_KEY = ['partQuestions'];

export const getPartQuestions = (roundPartId: number) => {
  return axios
    .get<QuestionResponse[]>(`${url}/api/recruitment/questions`, { params: { roundPartId } })
    .then((res) => res.data);
};

export type ApplicantResultStage = 'DOCUMENT' | 'FINAL';

export interface ApplicantResultResponse {
  // 서류 불합격자는 최종 결과를 조회해도 DOCUMENT로 온다
  stage: ApplicantResultStage;
  roundName: string;
  status: 'NOT_SUBMITTED' | 'EVALUATING' | 'CHECK_PERIOD_ENDED' | 'PASS' | 'FAIL';
  // 백오피스 결과 안내 문구를 지원자 값으로 채운 평문 (줄바꿈 포함)
  message: string;
}

export const getApplicantResult = (stage: ApplicantResultStage, accessToken: string) => {
  return axios
    .get<ApplicantResultResponse>(
      `${url}/api/recruitment/results/${stage === 'DOCUMENT' ? 'document' : 'final'}`,
      withApplicantToken(accessToken),
    )
    .then((res) => res.data);
};

// 최종 결과를 먼저 보고, 서류 합격 후 면접 결과가 아직이면 서류 결과(합격 안내)를 보여준다
export const getLatestApplicantResult = async (accessToken: string) => {
  const finalResult = await getApplicantResult('FINAL', accessToken);
  if (finalResult.stage === 'FINAL' && finalResult.status === 'EVALUATING') {
    return getApplicantResult('DOCUMENT', accessToken);
  }
  return finalResult;
};

export const resetApplicantPassword = (payload: { verificationToken: string; newPassword: string }) => {
  return axios.post(`${url}/api/recruitment/applicants/password-reset`, payload);
};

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

export const getSubscriberPage = (interestPartName: string | undefined, page: number, token: AuthTokens) => {
  const authAxios = getAuthAxios(token);
  return authAxios
    .get<PageResponse<RecruitmentSubscriberResponse>>('/api/recruitment/subscribers', {
      params: { interestPartName, page },
    })
    .then((res) => res.data);
};

export const getSubscribers = (interestPartName: string | undefined, token: AuthTokens) => {
  const authAxios = getAuthAxios(token);
  return fetchAllPages((page) =>
    authAxios.get<PageResponse<RecruitmentSubscriberResponse>>('/api/recruitment/subscribers', {
      params: { interestPartName, ...page },
    }),
  );
};

export const getSubscriberInterestParts = (token: AuthTokens) => {
  const authAxios = getAuthAxios(token);
  return authAxios.get<string[]>('/api/recruitment/subscribers/interest-parts').then((res) => res.data);
};

export const RECRUITMENT_TEXTS_QUERY_KEY = ['recruitmentTexts'];

export const getRecruitmentTexts = (token: AuthTokens, page: number) => {
  const authAxios = getAuthAxios(token);
  return authAxios
    .get<PageResponse<RecruitmentTextResponse>>('/api/recruitment/texts', { params: { page } })
    .then((res) => res.data);
};

export const createRecruitmentText = (form: RecruitmentTextRequest, token: AuthTokens) => {
  const authAxios = getAuthAxios(token);
  return authAxios.post<RecruitmentTextResponse>('/api/recruitment/texts', form).then((res) => res.data);
};

export const updateRecruitmentText = (id: number, form: RecruitmentTextRequest, token: AuthTokens) => {
  const authAxios = getAuthAxios(token);
  return authAxios.put<RecruitmentTextResponse>(`/api/recruitment/texts/${id}`, form).then((res) => res.data);
};

export const cancelRecruitmentText = (id: number, token: AuthTokens) => {
  const authAxios = getAuthAxios(token);
  return authAxios.post(`/api/recruitment/texts/${id}/cancel`);
};

export const resendRecruitmentText = (id: number, token: AuthTokens) => {
  const authAxios = getAuthAxios(token);
  return authAxios.post(`/api/recruitment/texts/${id}/resend`);
};
