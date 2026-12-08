import { getCurrentRoundNotice } from 'src/apis/recruitment';
import {
  ApplicantSubmitStatus,
  ApplicantSummaryResponse,
  ApplicationResult,
  InterviewInfoResponse,
  ResultPublishResponse,
  ResultStage,
  ResultTemplateType,
  getApplicants,
  getInterviewInfos,
  getInterviewTimeSetting,
  getResultPublish,
  getResultTemplate,
} from 'src/apis/recruitmentAdmin';
import { AuthTokens } from 'src/store/useTokenStore';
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

// id는 결과 입력 API에 쓰는 지원서 id다. 면접 가능 시간은 서류 합격자만 있다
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

// 결과는 합격·불합격만 쓰고, API가 주는 보류(HOLD)는 미입력으로 본다
const toScreeningResult = (result: ApplicationResult | null) =>
  result === 'PASS' || result === 'FAIL' ? result : undefined;

const toInterviewSlots = (info?: InterviewInfoResponse) =>
  info?.interviewTimes.flatMap(({ date, times }) => times.map(({ startTime }) => `${date}T${startTime.slice(0, 5)}`));

const toInterviewInfo = ({ fixedInterviewDate, fixedInterviewSpot }: InterviewInfoResponse): InterviewInfo => ({
  date: fixedInterviewDate?.slice(0, 10) ?? '',
  time: fixedInterviewDate?.slice(11, 16) ?? '',
  place: fixedInterviewSpot ?? '',
});

const toScreeningApplicant = (
  applicant: ApplicantSummaryResponse,
  interviewInfos: Map<number, InterviewInfoResponse>,
): ScreeningApplicant[] =>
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
          interviewSlots: toInterviewSlots(interviewInfos.get(applicant.applicationId)),
        },
      ];

// 화면 문구는 프론트에서 정하고, 모르는 조건이 오면 서버 문구를 그대로 쓴다
const CONDITION_LABEL: Record<string, string> = {
  DOCUMENT_RESULT_ENTERED: '지원자 전원 서류 결과 입력',
  INTERVIEW_SCHEDULE_ENTERED: '서류 합격자 전원 면접 일시·대기 장소 입력',
  DOCUMENT_TEMPLATES_WRITTEN: '서류 합격·불합격 안내문 작성',
  FINAL_RESULT_ENTERED: '서류 합격자 전원 면접 결과 입력',
  FINAL_TEMPLATES_WRITTEN: '최종 합격·불합격 안내문 작성',
};

const toStagePublish = (publish: ResultPublishResponse): StagePublish => ({
  status: publish.status,
  publishAt: publish.publishAt?.slice(0, 16),
  reservable: publish.reservable,
  cancellable: publish.cancellable,
  conditions: publish.conditions.map(({ type, label, achieved, total }) => ({
    label: CONDITION_LABEL[type] ?? label,
    done: achieved,
    total,
  })),
});

export const getScreeningData = async (token: AuthTokens): Promise<ScreeningData> => {
  const [applicants, interviewInfos, documentPublish, finalPublish, templates, notice, interviewSetting] =
    await Promise.all([
      getApplicants(token),
      getInterviewInfos(token),
      getResultPublish('DOCUMENT', token),
      getResultPublish('FINAL', token),
      Promise.all(TEMPLATE_KEYS.map((key) => getResultTemplate(key, token))),
      getCurrentRoundNotice(),
      getInterviewTimeSetting(token),
    ]);
  const setting = toInterviewPeriod(interviewSetting);
  const interviewInfoById = new Map(interviewInfos.map((info) => [info.applicationId, info]));
  return {
    applicants: applicants
      .filter(({ submitStatus }) => submitStatus === 'SUBMITTED' || submitStatus === 'LATE_SUBMITTED')
      .flatMap((applicant) => toScreeningApplicant(applicant, interviewInfoById)),
    publish: { DOCUMENT: toStagePublish(documentPublish), FINAL: toStagePublish(finalPublish) },
    templates: Object.fromEntries(templates.map(({ type, text }) => [type, text])) as Record<TemplateKey, string>,
    savedTemplates: templates.filter(({ usingDefault }) => !usingDefault).map(({ type }) => type),
    interviews: Object.fromEntries(interviewInfos.map((info) => [info.applicationId, toInterviewInfo(info)])),
    recruitEndDate: notice?.applyEndAt?.slice(0, 10) ?? '',
    interviewPeriod: setting.startDate ? setting : null,
  };
};
