import { RecruitQuestion } from '@mypage/recruit/mock';
import { QuestionResponse } from 'src/apis/recruitment';
import { QuestionSaveRequest } from 'src/apis/recruitmentAdmin';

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

// 마지막 저장본과 비교해 삭제·수정·등록할 문항을 나눈다. 서버에 없는 문항은 화면에서 만든 임시 id를 갖는다
export const diffQuestions = (saved: RecruitQuestion[], current: RecruitQuestion[]) => {
  const savedById = new Map(saved.map((question) => [question.id, question]));
  const currentIds = new Set(current.map((question) => question.id));
  return {
    deletedIds: saved.filter((question) => !currentIds.has(question.id)).map((question) => Number(question.id)),
    updated: current.filter((question) => {
      const before = savedById.get(question.id);
      return !!before && JSON.stringify(before) !== JSON.stringify(question);
    }),
    created: current.filter((question) => !savedById.has(question.id)),
  };
};
