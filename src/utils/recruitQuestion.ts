import { QuestionResponse, QuestionType } from 'src/apis/recruitment';
import { QuestionSaveRequest } from 'src/apis/recruitmentAdmin';

// 백오피스 문항 설정과 지원서 2단계가 함께 쓰는 화면용 문항
export interface RecruitQuestionChoice {
  id: string;
  text: string;
}

export interface RecruitQuestion {
  id: string;
  type: QuestionType | null;
  isRequired: boolean;
  title: string;
  description: string;
  maxLength: string;
  choices: RecruitQuestionChoice[];
}

const CHOICE_TYPES = ['SINGLE_CHOICE', 'MULTIPLE_CHOICE'];

export const toRecruitQuestions = (questions: QuestionResponse[]): RecruitQuestion[] =>
  questions.map((question) => ({
    id: String(question.id),
    type: question.type,
    isRequired: question.required,
    title: question.question,
    description: question.detail ?? '',
    maxLength: question.charLimit ? String(question.charLimit) : '',
    choices: (question.options ?? []).map((option) => ({ id: String(option.id), text: option.label })),
  }));

// 유형마다 서버가 받는 값이 달라(장문만 글자 수 제한, 객관식만 선택지) 해당 유형의 값만 보낸다
export const toQuestionSaveRequest = (question: RecruitQuestion): QuestionSaveRequest => ({
  type: question.type ?? 'LONG_TEXT',
  question: question.title,
  detail: question.description || undefined,
  required: question.isRequired,
  charLimit: question.type === 'LONG_TEXT' && question.maxLength ? Number(question.maxLength) : undefined,
  options:
    question.type && CHOICE_TYPES.includes(question.type) ? question.choices.map((choice) => choice.text) : undefined,
});
