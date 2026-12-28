import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import styled from 'styled-components';

import Button from '@common/button/Button';
import CharCount from '@common/charCount/CharCount';
import Checkbox from '@common/checkbox/Checkbox';
import EmptyState from '@common/emptyState/EmptyState';
import { FieldDescription } from '@common/fieldStatus/FieldStatus';
import LoadingArea from '@common/loading/LoadingArea';
import Radio from '@common/radio/Radio';
import Textarea from '@common/textarea/Textarea';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import useShowFieldErrors from 'src/hooks/useShowFieldErrors';
import useToast from 'src/hooks/useToast';
import useApplicantSessionStore from 'src/store/useApplicantSessionStore';
import { RecruitQuestion } from '@utils/recruitQuestion';
import {
  ApplicationAnswerRequest,
  ApplicationBasicRequest,
  PART_QUESTIONS_QUERY_KEY,
  getPartQuestions,
  isApplicantUnauthorizedError,
  submitApplication,
  uploadApplicantFile,
} from 'src/apis/recruitment';
import { ApplyAnswersDraft, isLateSubmitOpen } from '@utils/applyDraft';
import { getServerErrorCode, getServerMessage } from '@utils/index';
import { parseKstDateTime } from '@utils/date';
import { toRecruitQuestions } from '@utils/recruitQuestion';
import { isUnfilled } from '@utils/validation';
import { media } from '@utils/constant/breakpoint';
import { Typography, typographyCss } from '@utils/constant/typography';

import ApplyFieldHeading from './ApplyFieldHeading';
import ApplyFileField from './ApplyFileField';
import ApplySubmitModal from './ApplySubmitModal';
import UploadLimitAlert, { isUploadLimitError } from './UploadLimitAlert';
import { applyFieldHeadingCss } from './applyFieldStyle';
import { REQUIRED_MESSAGE, toFieldStatus } from './validation';

const PORTFOLIO_FILE_TYPE = 'application/pdf';
const PORTFOLIO_FILE_MAX_BYTES = 30 * 1024 * 1024;
const LINK_REGEX = /^https?:\/\/\S+\.\S+$/;

const LINK_ERROR_MESSAGE = '올바른 URL을 입력해주세요.';
const UPLOAD_ERROR_MESSAGE = '업로드에 실패했습니다. 다시 시도해 주세요.';
const SUBMIT_ERROR_MESSAGE = '제출에 실패했습니다. 다시 시도해 주세요.';

// 고쳐서 다시 낼 수 있는 실패는 서버 안내 문구를 그대로 보여준다
const SUBMIT_ERROR_CODES_WITH_MESSAGE = [
  'RECRUITMENT_DUPLICATE_STUDENT_NUMBER',
  'RECRUITMENT_ALREADY_APPLIED',
  'RECRUITMENT_FILE_NOT_UPLOADED',
  'RECRUITMENT_INVALID_INTERVIEW_TIME',
];

type UploadedFile = { file: File; key: string };

const toAnswerRequests = (
  questions: RecruitQuestion[],
  texts: Record<string, string>,
  choices: Record<string, string[]>,
  files: Record<string, UploadedFile>,
): ApplicationAnswerRequest[] =>
  questions.flatMap((question): ApplicationAnswerRequest[] => {
    const questionId = Number(question.id);
    if (question.type === 'FILE') {
      const file = files[question.id];
      return file ? [{ questionId, answer: file.key }] : [];
    }
    if (question.type === 'SINGLE_CHOICE' || question.type === 'MULTIPLE_CHOICE') {
      const selected = choices[question.id] ?? [];
      return selected.length ? [{ questionId, optionIds: selected.map(Number) }] : [];
    }
    const text = texts[question.id]?.trim();
    return text ? [{ questionId, answer: text }] : [];
  });

// 저장 후 문항·선택지·글자 수 제한이 바뀌었을 수 있어, 지금 문항에 맞는 답변만 남긴다
const pickAnswers = (questions: RecruitQuestion[], answers?: ApplyAnswersDraft): ApplyAnswersDraft => {
  const texts: Record<string, string> = {};
  const choices: Record<string, string[]> = {};
  questions.forEach((question) => {
    const text = answers?.texts[question.id];
    if (text !== undefined && (question.type === 'LONG_TEXT' || question.type === 'LINK')) {
      texts[question.id] = question.maxLength ? text.slice(0, Number(question.maxLength)) : text;
    }
    const selected = answers?.choices[question.id]?.filter((id) => question.choices.some((choice) => choice.id === id));
    if (selected?.length) choices[question.id] = selected;
  });
  return { texts, choices };
};

const getPortfolioFileError = (file: File) => {
  if (file.type !== PORTFOLIO_FILE_TYPE) return 'PDF 파일만 업로드 가능합니다.';
  if (file.size > PORTFOLIO_FILE_MAX_BYTES) return '파일 용량이 초과되었습니다.';
  return undefined;
};

interface PartQuestionFormProps {
  questions: RecruitQuestion[];
  basicRequest: ApplicationBasicRequest;
  accessToken: string;
  applyEndAt: Date;
  onPrev: () => void;
  initialAnswers?: ApplyAnswersDraft;
  onDirtyChange: (isDirty: boolean) => void;
  onAnswersChange: (answers: ApplyAnswersDraft, hasFiles: boolean) => void;
  onSubmitted: (submittedAt: Date) => void;
  onApplyClosed: () => void;
}

const PartQuestionForm = ({
  questions,
  basicRequest,
  accessToken,
  applyEndAt,
  onPrev,
  initialAnswers,
  onDirtyChange,
  onAnswersChange,
  onSubmitted,
  onApplyClosed,
}: PartQuestionFormProps) => {
  const [initial] = useState(() => pickAnswers(questions, initialAnswers));
  const [texts, setTexts] = useState<Record<string, string>>(initial.texts);
  const [choices, setChoices] = useState<Record<string, string[]>>(initial.choices);
  const [files, setFiles] = useState<Record<string, UploadedFile>>({});
  const [fileErrors, setFileErrors] = useState<Record<string, string | undefined>>({});
  const [isSubmitConfirmOpen, setIsSubmitConfirmOpen] = useState(false);
  // 폼 진입이 마감 전이었다면 마감 후에도 제출할 수 있지만, 지각 제출임을 한 번 더 알린다
  const [isLateSubmit, setIsLateSubmit] = useState(false);
  const { showToast, toastProps } = useToast();
  const [isUploadLimitOpen, setIsUploadLimitOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { showErrors, validate } = useShowFieldErrors(rootRef);

  const isDirty =
    Object.values(texts).some((text) => !isUnfilled(text)) ||
    Object.values(choices).some((selected) => selected.length > 0) ||
    Object.keys(files).length > 0;

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    onAnswersChange({ texts, choices }, Object.keys(files).length > 0);
  }, [texts, choices, files, onAnswersChange]);

  const expireSession = useApplicantSessionStore((state) => state.expireSession);

  const uploadMutation = useMutation({
    mutationFn: ({ file }: { id: string; file: File }) => uploadApplicantFile(accessToken, 'PORTFOLIO', file),
    networkMode: 'always',
    onSuccess: (key, { id, file }) => setFiles((prev) => ({ ...prev, [id]: { file, key } })),
    onError: (error, { id }) => {
      if (isApplicantUnauthorizedError(error)) return expireSession();
      if (isUploadLimitError(error)) return setIsUploadLimitOpen(true);
      setFileErrors((prev) => ({ ...prev, [id]: UPLOAD_ERROR_MESSAGE }));
    },
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      submitApplication(accessToken, { ...basicRequest, answers: toAnswerRequests(questions, texts, choices, files) }),
    // 오프라인이면 react-query가 요청을 멈춰 두고 아무 안내도 하지 않으므로, 바로 실패시켜 다시 시도하게 한다
    networkMode: 'always',
    onSuccess: ({ submitAt }) => {
      setIsSubmitConfirmOpen(false);
      onSubmitted(parseKstDateTime(submitAt));
    },
    // 입력값은 그대로 두고 실패만 알린다
    onError: (error) => {
      setIsSubmitConfirmOpen(false);
      if (isApplicantUnauthorizedError(error)) return expireSession();
      const errorCode = getServerErrorCode(error);
      if (errorCode === 'RECRUITMENT_NOT_IN_APPLY_PERIOD') return onApplyClosed();
      const message = errorCode && SUBMIT_ERROR_CODES_WITH_MESSAGE.includes(errorCode) && getServerMessage(error);
      showToast('negative', message || SUBMIT_ERROR_MESSAGE);
    },
  });

  const getError = (question: RecruitQuestion, submitted = showErrors) => {
    const text = texts[question.id] ?? '';
    if (question.type === 'FILE' && fileErrors[question.id]) return fileErrors[question.id];
    if (!submitted) return undefined;
    if (question.type === 'LINK' && !isUnfilled(text) && !LINK_REGEX.test(text.trim())) return LINK_ERROR_MESSAGE;
    if (!question.isRequired) return undefined;
    const isEmpty =
      question.type === 'FILE'
        ? !files[question.id]
        : question.type === 'SINGLE_CHOICE' || question.type === 'MULTIPLE_CHOICE'
          ? !choices[question.id]?.length
          : isUnfilled(text);
    return isEmpty ? REQUIRED_MESSAGE : undefined;
  };

  const changeText = (id: string, value: string) => setTexts((prev) => ({ ...prev, [id]: value }));

  const selectFile = (id: string, file: File) => {
    const error = getPortfolioFileError(file);
    setFileErrors((prev) => ({ ...prev, [id]: error }));
    if (!error) uploadMutation.mutate({ id, file });
  };

  const removeFile = (id: string) =>
    setFiles((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

  const toggleChoice = (question: RecruitQuestion, choiceId: string, checked: boolean) =>
    setChoices((prev) => {
      if (question.type === 'SINGLE_CHOICE') return { ...prev, [question.id]: [choiceId] };
      const selected = prev[question.id] ?? [];
      return {
        ...prev,
        [question.id]: checked ? [...selected, choiceId] : selected.filter((id) => id !== choiceId),
      };
    });

  const submit = () => {
    // 거부·실패한 파일은 저장되지 않으므로, 파일 문항은 필수인데 파일이 없을 때만 제출을 막는다
    const hasError = questions.some((question) =>
      question.type === 'FILE' ? question.isRequired && !files[question.id] : getError(question, true),
    );
    if (!validate(hasError)) return;
    if (!isLateSubmitOpen(applyEndAt)) return onApplyClosed();
    setIsLateSubmit(Date.now() > applyEndAt.getTime());
    setIsSubmitConfirmOpen(true);
  };

  return (
    <Wrapper ref={rootRef}>
      <ToastWrapper>
        <Toast {...toastProps} />
      </ToastWrapper>
      <Fields>
        {questions.map((question, index) => {
          const heading = `${index + 1}. ${question.title}`;
          const error = getError(question);
          const text = texts[question.id] ?? '';

          if (question.type === 'LONG_TEXT') {
            return (
              <LongTextarea
                key={question.id}
                heading={heading}
                required={question.isRequired}
                placeholder="내용을 입력해 주세요"
                maxLength={Number(question.maxLength) || undefined}
                value={text}
                status={toFieldStatus(error)}
                caption={question.description || undefined}
                description={error}
                bottomTrailingContent={
                  question.maxLength && (
                    <Count>
                      {text.length}/{question.maxLength}
                    </Count>
                  )
                }
                onChange={(event) =>
                  changeText(
                    question.id,
                    question.maxLength ? event.target.value.slice(0, Number(question.maxLength)) : event.target.value,
                  )
                }
              />
            );
          }

          if (question.type === 'LINK') {
            return (
              <ApplyTextarea
                key={question.id}
                heading={heading}
                required={question.isRequired}
                inputMode="url"
                placeholder="https://"
                value={text}
                status={toFieldStatus(error)}
                caption={question.description || undefined}
                description={error}
                onChange={(event) => changeText(question.id, event.target.value.replace(/\n/g, ''))}
              />
            );
          }

          if (question.type === 'FILE') {
            return (
              <ApplyFileField
                key={question.id}
                heading={heading}
                required={question.isRequired}
                placeholder="파일을 선택해 주세요. (PDF 1개, 30MB 이하)"
                accept=".pdf"
                file={files[question.id]?.file}
                showFileSize
                loading={uploadMutation.isPending && uploadMutation.variables?.id === question.id}
                caption={question.description || undefined}
                error={error}
                onSelect={(file) => selectFile(question.id, file)}
                onRemove={() => removeFile(question.id)}
              />
            );
          }

          const selected = choices[question.id] ?? [];
          const ChoiceControl = question.type === 'SINGLE_CHOICE' ? Radio : Checkbox;
          return (
            <Field key={question.id} aria-invalid={!!error} tabIndex={-1}>
              <ApplyFieldHeading
                title={heading}
                required={question.isRequired}
                caption={question.description || undefined}
              />
              <ChoiceList>
                {question.choices.map((choice) => (
                  <ChoiceControl
                    key={choice.id}
                    label={choice.text}
                    checked={selected.includes(choice.id)}
                    onChange={(checked) => toggleChoice(question, choice.id, checked)}
                  />
                ))}
              </ChoiceList>
              {error && <FieldDescription $status="negative">{error}</FieldDescription>}
            </Field>
          );
        })}
      </Fields>
      <Actions>
        <Button color="assistive" onClick={onPrev}>
          이전
        </Button>
        <Button onClick={submit}>다음</Button>
      </Actions>
      {isUploadLimitOpen && <UploadLimitAlert onClose={() => setIsUploadLimitOpen(false)} />}
      {isSubmitConfirmOpen && (
        <ApplySubmitModal
          isLate={isLateSubmit}
          loading={submitMutation.isPending}
          onCancel={() => {
            if (!submitMutation.isPending) setIsSubmitConfirmOpen(false);
          }}
          onConfirm={() => submitMutation.mutate()}
        />
      )}
    </Wrapper>
  );
};

export interface PartQuestionStepProps extends Omit<PartQuestionFormProps, 'questions'> {
  roundPartId: number;
}

const PartQuestionStep = ({ roundPartId, ...props }: PartQuestionStepProps) => {
  const questionsQuery = useQuery({
    queryKey: [...PART_QUESTIONS_QUERY_KEY, roundPartId],
    queryFn: () => getPartQuestions(roundPartId),
    select: toRecruitQuestions,
  });

  if (questionsQuery.isPending) {
    return <LoadingArea minHeight={300} />;
  }
  if (questionsQuery.isError) return <EmptyState variant="error" />;

  // 파트가 바뀌면 문항이 달라지므로 답변 상태를 새로 만든다
  return <PartQuestionForm key={roundPartId} questions={questionsQuery.data} {...props} />;
};

export default PartQuestionStep;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 78px;
  width: 100%;

  ${media.xs} {
    gap: 52px;
  }
`;

const Fields = styled.div`
  display: flex;
  flex-direction: column;
  gap: 48px;
  width: 100%;

  ${media.xs} {
    gap: 42px;
  }
`;

const ApplyTextarea = styled(Textarea)`
  ${applyFieldHeadingCss}
`;

const LongTextarea = styled(ApplyTextarea)`
  textarea {
    min-height: 146px;
  }
`;

const Count = styled(CharCount)`
  font-weight: 500;
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  outline: none;
`;

const ChoiceList = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  margin-top: 8px;

  > div {
    padding: 12px 20px;
  }

  label {
    padding: 0;
    ${typographyCss(Typography.body1Normal.regular)}
  }
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
`;
