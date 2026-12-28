import { getCurrentRoundNotice } from 'src/apis/recruitment';
import {
  ApplicantSubmitStatus,
  ApplicantSummaryResponse,
  ApplicationResult,
  InterviewInfoResponse,
  ResultPublishResponse,
  ResultStage,
  ResultTemplateType,
  getApplicantPage,
  getInterviewTimeSetting,
  getResultPublish,
  getResultTemplate,
} from 'src/apis/recruitmentAdmin';
import { AuthTokens } from 'src/store/useTokenStore';
import { InterviewPeriod, toInterviewPeriod } from '@utils/recruitResult';

export const TEMPLATE_KEYS: ResultTemplateType[] = ['DOCUMENT_PASS', 'DOCUMENT_FAIL', 'FINAL_PASS', 'FINAL_FAIL'];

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
export interface ResultApplicant {
  id: number;
  name: string;
  studentId: string;
  part: string;
  submitStatus: ApplicantSubmitStatus;
  documentResult?: ApplicationResult;
  interviewResult?: ApplicationResult;
  interview?: InterviewInfo;
}

export interface InterviewApplicant {
  id: number;
  name: string;
  part: string;
  interviewSlots: string[];
  interview: InterviewInfo;
}

export interface ResultData {
  submittedCount: number;
  publish: Record<ResultStage, StagePublish>;
  templates: Record<ResultTemplateType, string>;
  savedTemplates: ResultTemplateType[];
  recruitEndDate: string;
  interviewPeriod: InterviewPeriod | null;
}

export const RESULT_QUERY_KEY = ['recruitResults'];

const toInterviewInfo = ({
  fixedInterviewDate,
  fixedInterviewSpot,
}: Pick<InterviewInfoResponse, 'fixedInterviewDate' | 'fixedInterviewSpot'>): InterviewInfo => ({
  date: fixedInterviewDate?.slice(0, 10) ?? '',
  time: fixedInterviewDate?.slice(11, 16) ?? '',
  place: fixedInterviewSpot ?? '',
});

export const toInterviewApplicant = (info: InterviewInfoResponse): InterviewApplicant => ({
  id: info.applicationId,
  name: info.name,
  part: info.part ?? '',
  interviewSlots: info.interviewTimes.flatMap(({ date, times }) =>
    times.map(({ startTime }) => `${date}T${startTime.slice(0, 5)}`),
  ),
  interview: toInterviewInfo(info),
});

export const toResultApplicant = (applicant: ApplicantSummaryResponse): ResultApplicant[] =>
  applicant.applicationId === null
    ? []
    : [
        {
          id: applicant.applicationId,
          name: applicant.name,
          studentId: applicant.studentNumber ?? '',
          part: applicant.part ?? '',
          submitStatus: applicant.submitStatus,
          documentResult: applicant.documentResult ?? undefined,
          interviewResult: applicant.finalResult ?? undefined,
          interview: applicant.fixedInterviewDate ? toInterviewInfo(applicant) : undefined,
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

export const getResultData = async (token: AuthTokens): Promise<ResultData> => {
  const [submitted, documentPublish, finalPublish, templates, notice, interviewSetting] = await Promise.all([
    getApplicantPage({ submitStatus: ['SUBMITTED', 'LATE_SUBMITTED'], page: 1, size: 1 }, token),
    getResultPublish('DOCUMENT', token),
    getResultPublish('FINAL', token),
    Promise.all(TEMPLATE_KEYS.map((key) => getResultTemplate(key, token))),
    getCurrentRoundNotice(),
    getInterviewTimeSetting(token),
  ]);
  const setting = toInterviewPeriod(interviewSetting);
  return {
    submittedCount: submitted.totalElements,
    publish: { DOCUMENT: toStagePublish(documentPublish), FINAL: toStagePublish(finalPublish) },
    templates: Object.fromEntries(templates.map(({ type, text }) => [type, text])) as Record<
      ResultTemplateType,
      string
    >,
    savedTemplates: templates.filter(({ usingDefault }) => !usingDefault).map(({ type }) => type),
    recruitEndDate: notice?.applyEndAt?.slice(0, 10) ?? '',
    interviewPeriod: setting.startDate ? setting : null,
  };
};
