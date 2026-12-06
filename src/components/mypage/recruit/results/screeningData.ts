import { getCurrentRoundNotice } from 'src/apis/recruitment';
import {
  ApplicantSubmitStatus,
  ApplicantSummaryResponse,
  ApplicationResult,
  ResultPublishResponse,
  ResultStage,
  ResultTemplateType,
  getApplicants,
  getInterviewTimeSetting,
  getResultPublish,
  getResultTemplate,
} from 'src/apis/recruitmentAdmin';
import { IToken } from 'src/store/useTokenStore';
import { InterviewPeriod, toInterviewPeriod } from '@utils/recruitResult';

export type ScreeningStage = ResultStage;
export type TemplateKey = ResultTemplateType;
export type ScreeningResult = 'PASS' | 'FAIL';

export const SCREENING_RESULT_LABEL: Record<ScreeningResult, string> = {
  PASS: '합격',
  FAIL: '불합격',
};

export const TEMPLATE_KEYS: TemplateKey[] = ['DOCUMENT_PASS', 'DOCUMENT_FAIL', 'FINAL_PASS', 'FINAL_FAIL'];

export interface ReservationCondition {
  label: string;
  done: number;
  total: number;
}

// publishAt은 화면 입력과 같은 YYYY-MM-DDTHH:mm 형태로 둔다
export interface StagePublish {
  status: ResultPublishResponse['status'];
  publishAt?: string;
  reservable: boolean;
  cancellable: boolean;
  conditions: ReservationCondition[];
}

export interface InterviewInfo {
  date: string;
  time: string;
  place: string;
}

// id는 결과 입력 API에 쓰는 지원서 id다. 면접 가능 시간은 받아 올 API가 없어 비어 있다
export interface ScreeningApplicant {
  id: number;
  name: string;
  studentId: string;
  part: string;
  submitStatus: ApplicantSubmitStatus;
  documentResult?: ScreeningResult;
  interviewResult?: ScreeningResult;
  interviewSlots?: string[];
}

export interface ScreeningData {
  applicants: ScreeningApplicant[];
  publish: Record<ScreeningStage, StagePublish>;
  templates: Record<TemplateKey, string>;
  savedTemplates: TemplateKey[];
  interviews: Record<number, InterviewInfo>;
  recruitEndDate: string;
  interviewPeriod: InterviewPeriod | null;
}

export const SCREENING_QUERY_KEY = ['recruitScreening'];

// 보류는 더 이상 입력하지 않으므로, 예전에 저장된 보류는 미입력으로 본다
const toScreeningResult = (result: ApplicationResult | null) =>
  result === 'PASS' || result === 'FAIL' ? result : undefined;

const toScreeningApplicant = (applicant: ApplicantSummaryResponse): ScreeningApplicant[] =>
  applicant.applicationId === null
    ? []
    : [
        {
          id: applicant.applicationId,
          name: applicant.name,
          studentId: applicant.studentNumber ?? '',
          part: applicant.part ?? '',
          submitStatus: applicant.submitStatus,
          documentResult: toScreeningResult(applicant.documentResult),
          interviewResult: toScreeningResult(applicant.finalResult),
        },
      ];

const toStagePublish = (publish: ResultPublishResponse): StagePublish => ({
  status: publish.status,
  publishAt: publish.publishAt?.slice(0, 16),
  reservable: publish.reservable,
  cancellable: publish.cancellable,
  conditions: publish.conditions.map(({ label, achieved, total }) => ({ label, done: achieved, total })),
});

export const getScreeningData = async (token: IToken): Promise<ScreeningData> => {
  const [applicants, documentPublish, finalPublish, templates, notice, interviewSetting] = await Promise.all([
    getApplicants(token),
    getResultPublish('DOCUMENT', token),
    getResultPublish('FINAL', token),
    Promise.all(TEMPLATE_KEYS.map((key) => getResultTemplate(key, token))),
    getCurrentRoundNotice(),
    getInterviewTimeSetting(token),
  ]);
  const setting = toInterviewPeriod(interviewSetting);
  return {
    applicants: applicants
      .filter(({ submitStatus }) => submitStatus === 'SUBMITTED' || submitStatus === 'LATE_SUBMITTED')
      .flatMap(toScreeningApplicant),
    publish: { DOCUMENT: toStagePublish(documentPublish), FINAL: toStagePublish(finalPublish) },
    templates: Object.fromEntries(templates.map(({ type, text }) => [type, text])) as Record<TemplateKey, string>,
    savedTemplates: templates.filter(({ usingDefault }) => !usingDefault).map(({ type }) => type),
    interviews: {},
    recruitEndDate: notice?.deadLine?.slice(0, 10) ?? '',
    interviewPeriod: setting.startDate ? setting : null,
  };
};
