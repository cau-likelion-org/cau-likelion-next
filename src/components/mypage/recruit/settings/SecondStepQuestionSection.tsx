import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import styled from 'styled-components';

import Alert from '@common/alert/Alert';
import Button from '@common/button/Button';
import Category from '@common/category/Category';
import EmptyState from '@common/emptyState/EmptyState';
import LinearLoading from '@common/loading/LinearLoading';
import LoadingArea from '@common/loading/LoadingArea';
import { createId } from '@utils/listSync';
import { IcPlus } from '@assets/svg';
import { getCurrentRoundNotice, getPartQuestions } from 'src/apis/recruitment';
import {
  ROUND_PARTS_QUERY_KEY,
  createQuestion,
  deleteQuestion,
  getRoundParts,
  reorderQuestions,
  updateQuestion as saveQuestion,
} from 'src/apis/recruitmentAdmin';
import useNotifyDirtyChange from 'src/hooks/useNotifyDirtyChange';
import useRequiredFieldsSave from 'src/hooks/useRequiredFieldsSave';
import useTokenStore from 'src/store/useTokenStore';
import { excludeCommonPart } from '@utils/index';
import { parseKstDateTime } from '@utils/recruitNotice';
import { diffQuestions, toQuestionSaveRequest, toRecruitQuestions } from '@utils/recruitQuestion';
import { Black, Orange } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

import { RecruitPartQuestions, RecruitQuestion, RecruitSecondStepSetting } from '../mock';
import QuestionCard, { MIN_CHOICES, isChoiceType } from './QuestionCard';
import RecruitInfoBox, { InfoText } from './RecruitInfoBox';

const LOCK_NOTICE = '접수가 시작되면 문항을 변경할 수 없습니다';

const isQuestionValid = (question: RecruitQuestion) => {
  if (!question.type || question.title.trim() === '') return false;
  if (question.type === 'LONG_TEXT' && question.maxLength === '') return false;
  if (isChoiceType(question.type)) {
    return question.choices.length >= MIN_CHOICES && question.choices.every((choice) => choice.text.trim() !== '');
  }
  return true;
};

const createEmptyQuestion = (): RecruitQuestion => ({
  id: createId(),
  type: null,
  isRequired: true,
  title: '',
  description: '',
  maxLength: '',
  choices: [],
});

const partQuestionsKey = (roundPartId: number) => ['partQuestions', roundPartId];
const ALL_PART_QUESTIONS_KEY = ['partQuestions', 'all'];

export interface SecondStepQuestionSectionProps {
  onSaved: (isUpdate: boolean) => void;
  onSaveFailed: () => void;
  onDirtyChange?: (isDirty: boolean) => void;
  // 정원을 등록한 파트가 없을 때 안내 알림의 [닫기]를 누르면 호출된다
  onPartsMissing: () => void;
}

interface SecondStepQuestionFormProps extends Omit<SecondStepQuestionSectionProps, 'onPartsMissing'> {
  initialValues: RecruitSecondStepSetting;
  onSaveInterrupted: () => void;
}

const SecondStepQuestionForm = ({
  initialValues,
  onSaved,
  onSaveFailed,
  onSaveInterrupted,
  onDirtyChange,
}: SecondStepQuestionFormProps) => {
  const tokenState = useTokenStore((state) => state.token);
  const queryClient = useQueryClient();
  const hasQuestions = initialValues.parts.some((part) => part.questions.length > 0);
  const [values, setValues] = useState(initialValues);
  const [savedValues, setSavedValues] = useState<RecruitSecondStepSetting | null>(hasQuestions ? initialValues : null);
  const [isEditing, setIsEditing] = useState(!initialValues.isLocked && !hasQuestions);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [activePartId, setActivePartId] = useState(initialValues.parts[0]?.partId);
  useNotifyDirtyChange(JSON.stringify(values) !== JSON.stringify(savedValues ?? initialValues), onDirtyChange);

  const readOnly = !isEditing || values.isLocked;
  const activePart = values.parts.find((part) => part.partId === activePartId);
  const questions = activePart?.questions ?? [];
  const isValid = values.parts.every((part) => part.questions.every(isQuestionValid));

  const setQuestions = (next: RecruitQuestion[]) => {
    setValues((prev) => ({
      ...prev,
      parts: prev.parts.map((part) => (part.partId === activePartId ? { ...part, questions: next } : part)),
    }));
  };

  const updateQuestion = (id: string, patch: Partial<RecruitQuestion>) => {
    setQuestions(questions.map((question) => (question.id === id ? { ...question, ...patch } : question)));
  };

  const wrapperRef = useRef<HTMLDivElement>(null);
  const { showErrors, validate, hideErrors } = useRequiredFieldsSave(wrapperRef);

  // 미완성 문항이 있으면 그 파트 탭으로 옮겨 첫 오류 위치를 보여주고, 없으면 저장 확인을 띄운다
  const requestSave = () => {
    if (validate(!isValid)) return setIsConfirmOpen(true);
    const invalidPart = values.parts.find((part) => !part.questions.every(isQuestionValid));
    if (invalidPart) setActivePartId(invalidPart.partId);
  };

  // 파트마다 삭제 → 수정 → 등록 → 순서 변경 순으로 보내고, 서버 id가 붙은 문항으로 다시 받아 화면 상태를 맞춘다
  const savePart = async (part: RecruitPartQuestions) => {
    const before = (savedValues ?? initialValues).parts.find((item) => item.partId === part.partId)?.questions ?? [];
    const { deletedIds, updated, created } = diffQuestions(before, part.questions);
    for (const id of deletedIds) await deleteQuestion(id, tokenState);
    for (const question of updated)
      await saveQuestion(Number(question.id), toQuestionSaveRequest(question), tokenState);
    const createdIds = new Map<string, number>();
    for (const question of created) {
      const { id } = await createQuestion(part.partId, toQuestionSaveRequest(question), tokenState);
      createdIds.set(question.id, id);
    }
    const toServerId = (question: RecruitQuestion) => createdIds.get(question.id) ?? Number(question.id);
    const order = part.questions.map(toServerId);
    const serverOrder = [
      ...before.filter((question) => !deletedIds.includes(Number(question.id))).map(toServerId),
      ...created.map(toServerId),
    ];
    if (order.join() !== serverOrder.join()) await reorderQuestions(part.partId, order, tokenState);
    const fresh = await getPartQuestions(part.partId);
    queryClient.setQueryData(partQuestionsKey(part.partId), fresh);
    return { ...part, questions: toRecruitQuestions(fresh) };
  };

  const saveMutation = useMutation({
    mutationFn: async (nextValues: RecruitSecondStepSetting) => {
      const parts: RecruitPartQuestions[] = [];
      for (const part of nextValues.parts) parts.push(await savePart(part));
      return { ...nextValues, parts };
    },
    onSuccess: (nextValues) => {
      setValues(nextValues);
      setSavedValues(nextValues);
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ALL_PART_QUESTIONS_KEY });
      onSaved(!!savedValues);
    },
    // 일부 요청만 반영됐을 수 있어, 다시 저장할 때 같은 문항이 중복 등록되지 않도록 서버 상태로 다시 연다
    onError: () => {
      onSaveFailed();
      onSaveInterrupted();
    },
  });

  const handleSave = () => {
    setIsConfirmOpen(false);
    saveMutation.mutate(values);
  };

  const handleCancel = () => {
    hideErrors();
    if (savedValues) setValues(savedValues);
    setIsEditing(false);
  };

  return (
    <Wrapper ref={wrapperRef}>
      <PartCategory
        items={values.parts.map((part) => ({ key: String(part.partId), label: part.partName }))}
        activeKey={String(activePartId)}
        onChange={(key) => setActivePartId(Number(key))}
        size="xlarge"
      />
      <RecruitInfoBox title={LOCK_NOTICE}>
        <InfoText>모든 파트에 같은 질문을 넣으려면 파트마다 따로 작성해 주세요.</InfoText>
      </RecruitInfoBox>
      <Group>
        <SectionTitle>문항</SectionTitle>
        {questions.length > 0 && (
          <QuestionList>
            {questions.map((question, index) => (
              <QuestionCard
                key={question.id}
                index={index}
                question={question}
                readOnly={readOnly}
                showErrors={showErrors}
                onChange={(patch) => updateQuestion(question.id, patch)}
                onRemove={() => setQuestions(questions.filter((item) => item.id !== question.id))}
              />
            ))}
          </QuestionList>
        )}
        {!readOnly && (
          <Button
            color="assistive"
            trailingIcon={<IcPlus width={20} height={20} />}
            onClick={() => setQuestions([...questions, createEmptyQuestion()])}
          >
            문항추가
          </Button>
        )}
      </Group>
      <Actions>
        {isEditing && !values.isLocked ? (
          <>
            {savedValues && (
              <Button color="assistive" onClick={handleCancel}>
                취소
              </Button>
            )}
            <Button disabled={!savedValues && !isValid} loading={saveMutation.isPending} onClick={requestSave}>
              저장
            </Button>
          </>
        ) : (
          <Button variant="outlined" disabled={values.isLocked} onClick={() => setIsEditing(true)}>
            수정
          </Button>
        )}
      </Actions>
      {isConfirmOpen && (
        <Alert
          heading={LOCK_NOTICE}
          body="문항을 저장할까요?"
          onDimmerClick={() => setIsConfirmOpen(false)}
          actions={[
            { label: '취소', variant: 'assistive', onClick: () => setIsConfirmOpen(false) },
            { label: '저장', variant: 'primary', onClick: handleSave },
          ]}
        />
      )}
    </Wrapper>
  );
};

const SecondStepQuestionSection = ({ onPartsMissing, ...props }: SecondStepQuestionSectionProps) => {
  const tokenState = useTokenStore((state) => state.token);
  const queryClient = useQueryClient();
  const [formKey, setFormKey] = useState(0);
  const roundPartsQuery = useQuery({ queryKey: ROUND_PARTS_QUERY_KEY, queryFn: () => getRoundParts(tokenState) });
  const noticeQuery = useQuery({ queryKey: ['recruitNotice'], queryFn: getCurrentRoundNotice });
  // 정원을 등록한 파트만 문항을 둘 수 있다
  const parts = excludeCommonPart(
    (roundPartsQuery.data?.parts ?? []).flatMap(({ partName, roundPartId }) =>
      roundPartId === null ? [] : [{ name: partName, roundPartId }],
    ),
  );
  const roundPartIds = parts.map(({ roundPartId }) => roundPartId);
  // useQueries를 쓰면 공유 청크의 react-query 모듈이 나뉘어 모든 페이지 번들이 커져서, 한 쿼리로 묶어 받는다
  const questionsQuery = useQuery({
    queryKey: [...ALL_PART_QUESTIONS_KEY, roundPartIds],
    queryFn: () => Promise.all(roundPartIds.map((roundPartId) => getPartQuestions(roundPartId))),
    enabled: roundPartsQuery.isSuccess,
  });

  const queries = [roundPartsQuery, noticeQuery, questionsQuery];
  if (queries.some((query) => query.isPending)) {
    return (
      <LoadingArea minHeight={300}>
        <LinearLoading />
      </LoadingArea>
    );
  }
  if (queries.some((query) => query.isError)) return <EmptyState variant="error" />;
  if (parts.length === 0) {
    return (
      <Alert
        heading="파트별 모집 정원이 설정되지 않았습니다."
        body="기수 설정에서 파트별 모집 정원을 먼저 등록해 주세요."
        onDimmerClick={onPartsMissing}
        actions={[{ label: '닫기', variant: 'primary', onClick: onPartsMissing }]}
      />
    );
  }

  const startDate = noticeQuery.data?.startDate;
  const initialValues: RecruitSecondStepSetting = {
    isLocked: !!startDate && parseKstDateTime(startDate) <= new Date(),
    parts: parts.map((part, index) => ({
      partId: part.roundPartId,
      partName: part.name,
      questions: toRecruitQuestions(questionsQuery.data?.[index] ?? []),
    })),
  };

  return (
    <SecondStepQuestionForm
      key={formKey}
      initialValues={initialValues}
      onSaveInterrupted={async () => {
        await queryClient.refetchQueries({ queryKey: ['partQuestions'] });
        setFormKey((prev) => prev + 1);
      }}
      {...props}
    />
  );
};

export default SecondStepQuestionSection;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 42px;
  width: 100%;
  padding: 38px 14px;
`;

// Figma: 선택된 파트 칩은 주황 배경에 SemiBold (공통 Category 기본값은 검정 배경)
const PartCategory = styled(Category)`
  & > button[aria-selected='true'] {
    background-color: ${Orange.o500};
    font-weight: 600;
  }
`;

const Group = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 100%;
`;

const SectionTitle = styled.h2`
  margin: 0;
  color: ${Black.b900};
  ${typographyCss(Typography.title3.bold)}
`;

const QuestionList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 100%;
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 20px;
  width: 100%;
`;
