import { describe, expect, it } from 'vitest';

import { RecruitQuestion } from '@mypage/recruit/mock';

import { diffQuestions, toQuestionSaveRequest, toRecruitQuestions } from './recruitQuestion';

const question = (id: string, patch: Partial<RecruitQuestion> = {}): RecruitQuestion => ({
  id,
  type: 'LONG_TEXT',
  isRequired: true,
  title: `문항 ${id}`,
  description: '',
  maxLength: '500',
  choices: [],
  ...patch,
});

describe('toRecruitQuestions', () => {
  it('서버 문항을 화면 문항 형태로 바꾼다', () => {
    expect(
      toRecruitQuestions([
        {
          id: 1,
          type: 'SINGLE_CHOICE',
          question: '관심 분야',
          detail: null,
          required: false,
          charLimit: null,
          options: [{ id: 10, label: '웹' }],
        },
      ]),
    ).toEqual([
      {
        id: '1',
        type: 'SINGLE_CHOICE',
        isRequired: false,
        title: '관심 분야',
        description: '',
        maxLength: '',
        choices: [{ id: '10', text: '웹' }],
      },
    ]);
  });
});

describe('toQuestionSaveRequest', () => {
  it('장문은 글자 수 제한만 보낸다', () => {
    expect(toQuestionSaveRequest(question('1', { description: '설명' }))).toEqual({
      type: 'LONG_TEXT',
      question: '문항 1',
      detail: '설명',
      required: true,
      charLimit: 500,
      options: undefined,
    });
  });

  it('객관식은 선택지 문구만 보낸다', () => {
    const request = toQuestionSaveRequest(
      question('1', {
        type: 'MULTIPLE_CHOICE',
        choices: [
          { id: 'a', text: '웹' },
          { id: 'b', text: '앱' },
        ],
      }),
    );
    expect(request.options).toEqual(['웹', '앱']);
    expect(request.charLimit).toBeUndefined();
  });
});

describe('diffQuestions', () => {
  it('저장본과 비교해 삭제·수정·등록할 문항을 나눈다', () => {
    const saved = [question('1'), question('2'), question('3')];
    const current = [question('3'), question('1', { title: '바뀐 문항' }), question('new-1')];
    const { deletedIds, updated, created } = diffQuestions(saved, current);
    expect(deletedIds).toEqual([2]);
    expect(updated.map(({ id }) => id)).toEqual(['1']);
    expect(created.map(({ id }) => id)).toEqual(['new-1']);
  });

  it('순서만 바뀐 문항은 수정 대상이 아니다', () => {
    const { deletedIds, updated, created } = diffQuestions(
      [question('1'), question('2')],
      [question('2'), question('1')],
    );
    expect({ deletedIds, updated, created }).toEqual({ deletedIds: [], updated: [], created: [] });
  });
});
