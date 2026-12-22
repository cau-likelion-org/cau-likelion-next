import { KeyboardEvent, useState } from 'react';
import { useRouter } from 'next/router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import styled, { css } from 'styled-components';

import Alert from '@common/alert/Alert';
import LeaveConfirmAlert from '@common/alert/LeaveConfirmAlert';
import Button from '@common/button/Button';
import CharCount from '@common/charCount/CharCount';
import Checkbox from '@common/checkbox/Checkbox';
import BackHeader from '@common/header/BackHeader';
import Radio from '@common/radio/Radio';
import Textarea from '@common/textarea/Textarea';
import TextField from '@common/textField/TextField';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import InfoList from '@common/infoList/InfoList';
import ApplyFieldHeading from '@recruit/apply/ApplyFieldHeading';
import { applyFieldHeadingCss } from '@recruit/apply/applyFieldStyle';
import { EMAIL_FORMAT_MESSAGE, PHONE_FORMAT_MESSAGE } from '@recruit/apply/validation';
import {
  APPLY_FORM_OPTIONS_QUERY_KEY,
  FormOptionItem,
  PART_QUESTIONS_QUERY_KEY,
  getApplyFormOptions,
  getPartQuestions,
} from 'src/apis/recruitment';
import {
  APPLICANTS_QUERY_KEY,
  APPLICANT_QUERY_KEY,
  ApplicantDetailResponse,
  ApplicantSummaryResponse,
  deleteApplicant,
  updateApplicantProfile,
} from 'src/apis/recruitmentAdmin';
import useLeaveGuard from 'src/hooks/useLeaveGuard';
import useToast from 'src/hooks/useToast';
import useTokenStore from 'src/store/useTokenStore';
import { IcDocument, IcDownload, IcLink } from '@assets/svg';
import { formatFileSize, getFileNameFromUrl, getServerErrorCode } from '@utils/index';
import { downloadBlob } from '@utils/csv';
import { parseKstDateTime, toDateTimeLabel } from '@utils/date';
import { formatInterviewTimes } from '@utils/interviewTimes';
import {
  formatPhoneNumber,
  isEmailFormatInvalid,
  isPhoneFormatInvalid,
  isUnfilled,
  toPhoneDigits,
} from '@utils/validation';
import { REQUIRED_FIELD_MESSAGE } from '@utils/constant';
import { Black, Label } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

const LIST_PATH = '/mypage/recruit/applicants';

const DUPLICATE_EMAIL_MESSAGE = '이미 다른 지원자가 사용 중인 이메일입니다.';

interface ApplicantFile {
  name: string;
  url: string;
}

const toApplicantFile = (url: string, fileName: string | null): ApplicantFile => ({
  name: fileName ?? getFileNameFromUrl(url),
  url,
});

const toOptionLabel = (options: FormOptionItem[] | undefined, value: string) =>
  options?.find((option) => option.value === value)?.label ?? value;

const toContact = ({ name, phone, email }: ApplicantSummaryResponse | ApplicantDetailResponse) => ({
  name,
  phone: toPhoneDigits(phone),
  email,
});

const openInNewTab = (url: string) => window.open(url, '_blank', 'noopener,noreferrer');

const getLinkFieldProps = (open: () => void) => ({
  onClick: open,
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => event.key === 'Enter' && open(),
});

const fetchFileBlob = async (file: ApplicantFile) => {
  const response = await fetch(file.url);
  if (!response.ok) throw new Error('file not found');
  return response.blob();
};

const downloadFile = async (file: ApplicantFile) => downloadBlob(file.name, await fetchFileBlob(file));

// 파일을 받은 뒤에 새 탭을 열면 팝업 차단에 걸리므로, 누른 순간 빈 탭을 열어 두고 열 수 있는지 확인한 뒤 원본 주소로 보낸다
// (받은 파일을 Blob URL로 띄우면 관리자 페이지 origin에서 열려, 파일 속 스크립트가 실행될 수 있다)
const viewFile = async ({ file, tab }: { file: ApplicantFile; tab: Window | null }) => {
  await fetchFileBlob(file);
  if (tab) tab.location.href = file.url;
  else openInNewTab(file.url);
};

export interface ApplicantDetailViewProps {
  applicant: ApplicantSummaryResponse | ApplicantDetailResponse;
  // 지난 회차 지원자면 그 회차 id. 지난 회차는 조회만 할 수 있다
  roundId?: number;
  canDelete: boolean;
}

const ApplicantDetailView = ({ applicant, roundId, canDelete }: ApplicantDetailViewProps) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const tokenState = useTokenStore((state) => state.token);
  const detail = 'answers' in applicant ? applicant : undefined;
  const savedContact = toContact(applicant);
  const [isEditing, setIsEditing] = useState(false);
  const [contact, setContact] = useState(savedContact);
  const [showErrors, setShowErrors] = useState(false);
  const [duplicatedEmail, setDuplicatedEmail] = useState<string | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const { showToast, toastProps } = useToast();
  const isDirty =
    isEditing &&
    (contact.name !== savedContact.name ||
      contact.phone !== savedContact.phone ||
      contact.email !== savedContact.email);
  const { isConfirmOpen, confirmLeave, cancelLeave } = useLeaveGuard(isDirty);

  const formOptionsQuery = useQuery({
    queryKey: APPLY_FORM_OPTIONS_QUERY_KEY,
    queryFn: getApplyFormOptions,
    enabled: !!detail,
  });
  const partQuestionsQuery = useQuery({
    queryKey: [...PART_QUESTIONS_QUERY_KEY, detail?.roundPartId],
    queryFn: () => getPartQuestions(detail?.roundPartId ?? 0),
    enabled: !!detail,
  });

  const refreshApplicants = () => queryClient.invalidateQueries({ queryKey: APPLICANTS_QUERY_KEY });

  const updateMutation = useMutation({
    mutationFn: () =>
      updateApplicantProfile(
        applicant.applicantId,
        { name: contact.name.trim(), phone: contact.phone, email: contact.email.trim() },
        tokenState,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...APPLICANT_QUERY_KEY, applicant.applicantId] });
      setIsEditing(false);
      setShowErrors(false);
      refreshApplicants();
      showToast('positive', '변경사항이 저장되었습니다.');
    },
    onError: (error) => {
      if (getServerErrorCode(error) === 'RECRUITMENT_DUPLICATE_APPLICANT_EMAIL') {
        setDuplicatedEmail(contact.email);
        setShowErrors(true);
        return;
      }
      showToast('negative', '변경사항을 저장하지 못했습니다.\n다시 시도해 주세요.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteApplicant(applicant.applicantId, tokenState),
    onSuccess: () => {
      refreshApplicants();
      router.replace({ pathname: LIST_PATH, query: { deleted: 'true' } });
    },
    onError: () => {
      setIsDeleteOpen(false);
      showToast('negative', '지원서를 삭제하지 못했습니다.\n다시 시도해 주세요.');
    },
  });

  const downloadMutation = useMutation({
    mutationFn: downloadFile,
    networkMode: 'always',
    onError: () => showToast('negative', '파일을 불러올 수 없습니다.'),
  });

  const viewMutation = useMutation({
    mutationFn: viewFile,
    networkMode: 'always',
    onError: (_, { tab }) => {
      tab?.close();
      showToast('negative', '파일을 불러올 수 없습니다.');
    },
  });

  const openFile = (file: ApplicantFile) => {
    const tab = window.open('', '_blank');
    if (tab) tab.opener = null;
    viewMutation.mutate({ file, tab });
  };

  const emailError =
    isUnfilled(contact.email) || isEmailFormatInvalid(contact.email)
      ? EMAIL_FORMAT_MESSAGE
      : contact.email === duplicatedEmail
        ? DUPLICATE_EMAIL_MESSAGE
        : undefined;
  const contactErrors = {
    name: isUnfilled(contact.name) ? REQUIRED_FIELD_MESSAGE : undefined,
    phone: isUnfilled(contact.phone)
      ? REQUIRED_FIELD_MESSAGE
      : isPhoneFormatInvalid(contact.phone)
        ? PHONE_FORMAT_MESSAGE
        : undefined,
    email: emailError,
  };

  const saveContact = () => {
    if (Object.values(contactErrors).some(Boolean)) return setShowErrors(true);
    updateMutation.mutate();
  };

  const cancelEdit = () => {
    setContact(savedContact);
    setDuplicatedEmail(null);
    setShowErrors(false);
    setIsEditing(false);
  };

  const contactField = (key: keyof typeof contact, label: string) => ({
    label,
    value: isEditing ? (
      <ContactField
        aria-label={label}
        value={contact[key]}
        status={showErrors && contactErrors[key] ? 'negative' : 'normal'}
        description={showErrors ? contactErrors[key] : undefined}
        maxLength={key === 'name' ? 10 : undefined}
        onChange={(event) =>
          setContact((prev) => ({
            ...prev,
            [key]: key === 'phone' ? toPhoneDigits(event.target.value) : event.target.value,
          }))
        }
      />
    ) : key === 'phone' ? (
      formatPhoneNumber(contact.phone)
    ) : (
      contact[key]
    ),
  });

  const answers = detail?.answers ?? [];
  const portalCapture = detail?.capInfo ? toApplicantFile(detail.capInfo, detail.capInfoFileName) : undefined;
  const formOptions = formOptionsQuery.data;

  return (
    <Page>
      <BackHeader
        label="지원자 목록으로 돌아가기"
        onClick={() => router.push({ pathname: LIST_PATH, query: roundId ? { roundId } : undefined })}
      />
      <Sections>
        <TitleRow>
          <PageTitle>지원자 정보</PageTitle>
          {detail && (
            <SubmittedAt>
              <span>제출 일시</span>
              <span>ㅣ</span>
              <span>{toDateTimeLabel(parseKstDateTime(detail.submittedAt)).replace(/\./g, '/')}</span>
            </SubmittedAt>
          )}
        </TitleRow>
        <Section>
          <SectionHeader>
            <SectionTitle>기본 정보</SectionTitle>
            <SectionActions>
              {isEditing ? (
                <>
                  <Button
                    size="small"
                    variant="outlined"
                    color="assistive"
                    disabled={updateMutation.isPending}
                    onClick={cancelEdit}
                  >
                    취소
                  </Button>
                  <Button size="small" disabled={!isDirty} loading={updateMutation.isPending} onClick={saveContact}>
                    저장
                  </Button>
                </>
              ) : (
                !roundId && (
                  <>
                    <Button size="small" variant="outlined" onClick={() => setIsEditing(true)}>
                      수정
                    </Button>
                    {canDelete && (
                      <Button size="small" color="assistive" onClick={() => setIsDeleteOpen(true)}>
                        지원서 삭제
                      </Button>
                    )}
                  </>
                )
              )}
            </SectionActions>
          </SectionHeader>
          <InfoList
            labelWidth={140}
            rows={[contactField('name', '이름'), contactField('phone', '전화번호'), contactField('email', '이메일')]}
          />
          {isEditing && <EditCaption>이메일을 바꾸면 지원자의 로그인 이메일도 함께 바뀝니다.</EditCaption>}
          {detail && (
            <InfoList
              labelWidth={140}
              rows={[
                { label: '학번', value: detail.studentNumber },
                { label: '학과', value: detail.department },
                { label: '학년', value: toOptionLabel(formOptions?.grades, detail.grade) },
                { label: '이수 학기', value: String(detail.semester) },
                { label: '학적', value: toOptionLabel(formOptions?.enrollments, detail.enrollment) },
                { label: '지원 경로', value: toOptionLabel(formOptions?.sources, detail.source) },
                { label: '면접 가능 시간', value: formatInterviewTimes(detail.interviewTimes) },
                {
                  label: '포탈 내정보수정 캡처',
                  value: portalCapture && (
                    <PortalRow>
                      <FileLink
                        aria-label="포탈 내정보수정 캡처"
                        readOnly
                        value={portalCapture.name}
                        leadingIcon={<IcDocument width={22} height={22} />}
                        {...getLinkFieldProps(() => openFile(portalCapture))}
                      />
                      <IconButton
                        type="button"
                        aria-label="포탈 내정보수정 캡처 다운로드"
                        onClick={() => downloadMutation.mutate(portalCapture)}
                      >
                        <IcDownload width={22} height={22} />
                      </IconButton>
                    </PortalRow>
                  ),
                },
              ]}
            />
          )}
        </Section>
        {answers.length > 0 && (
          <AnswerSection>
            <SectionTitle>2단계 문항 답변</SectionTitle>
            <Answers>
              {answers.map((answer, index) => {
                const heading = `${index + 1}. ${answer.question}`;
                // 보기 전체와 글자 수 제한은 상세 응답에 없어 파트 문항에서 가져온다
                const question = partQuestionsQuery.data?.find((item) => item.id === answer.questionId);

                if (answer.type === 'LONG_TEXT') {
                  const text = answer.answer ?? '';
                  return (
                    <AnswerTextarea
                      key={answer.questionId}
                      heading={heading}
                      required={answer.required}
                      readOnly
                      value={text}
                      bottomTrailingContent={
                        question?.charLimit && (
                          <Count>
                            {text.length}/{question.charLimit}
                          </Count>
                        )
                      }
                    />
                  );
                }

                if (answer.type === 'LINK') {
                  const link = answer.answer?.trim();
                  const isOpenable = !!link && /^https?:\/\//.test(link);
                  const LinkField = isOpenable ? LinkAnswerField : AnswerField;
                  return (
                    <LinkField
                      key={answer.questionId}
                      heading={heading}
                      required={answer.required}
                      readOnly
                      value={link || '-'}
                      leadingIcon={<IcLink width={22} height={22} />}
                      {...(isOpenable && getLinkFieldProps(() => openInNewTab(link)))}
                    />
                  );
                }

                if (answer.type === 'FILE') {
                  const file = answer.answer ? toApplicantFile(answer.answer, answer.fileName) : undefined;
                  const FileField = file ? LinkAnswerField : AnswerField;
                  return (
                    <FileField
                      key={answer.questionId}
                      heading={heading}
                      required={answer.required}
                      readOnly
                      value={
                        file && answer.fileSize !== null
                          ? `${file.name} · ${formatFileSize(answer.fileSize)}`
                          : (file?.name ?? '-')
                      }
                      leadingIcon={<IcDocument width={22} height={22} />}
                      {...(file && getLinkFieldProps(() => openFile(file)))}
                      trailingContent={
                        file && (
                          <IconButton
                            type="button"
                            aria-label={`${answer.question} 다운로드`}
                            onClick={() => downloadMutation.mutate(file)}
                          >
                            <IcDownload width={22} height={22} />
                          </IconButton>
                        )
                      }
                    />
                  );
                }

                const ChoiceControl = answer.type === 'SINGLE_CHOICE' ? Radio : Checkbox;
                const choices = question?.options ?? answer.selectedOptions;
                return (
                  <ChoiceField key={answer.questionId}>
                    <ApplyFieldHeading title={heading} required={answer.required} />
                    <ChoiceList>
                      {choices.map((choice) => {
                        const isSelected = answer.selectedOptions.some((option) => option.id === choice.id);
                        return (
                          <ChoiceItem key={choice.id} $selected={isSelected}>
                            <ChoiceControl label={choice.label} checked={isSelected} onChange={() => {}} />
                          </ChoiceItem>
                        );
                      })}
                    </ChoiceList>
                  </ChoiceField>
                );
              })}
            </Answers>
          </AnswerSection>
        )}
      </Sections>
      {isConfirmOpen && <LeaveConfirmAlert onCancel={cancelLeave} onConfirm={confirmLeave} />}
      {isDeleteOpen && (
        <Alert
          align="center"
          heading={'삭제 후에는 복구가 어렵습니다.\n지원서를 삭제하시겠습니까?'}
          onDimmerClick={() => !deleteMutation.isPending && setIsDeleteOpen(false)}
          actions={[
            {
              label: '취소',
              variant: 'assistive',
              disabled: deleteMutation.isPending,
              onClick: () => setIsDeleteOpen(false),
            },
            {
              label: '삭제하기',
              variant: 'primary',
              disabled: deleteMutation.isPending,
              onClick: () => deleteMutation.mutate(),
            },
          ]}
        />
      )}
      <ToastWrapper>
        <Toast {...toastProps} />
      </ToastWrapper>
    </Page>
  );
};

export default ApplicantDetailView;

const Page = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 1060px;
  padding: 0 20px 80px;
  box-sizing: content-box;
`;

const Sections = styled.div`
  display: flex;
  flex-direction: column;
  gap: 42px;
`;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
`;

const PageTitle = styled.h2`
  margin: 0;
  color: ${Black.b900};
  ${typographyCss(Typography.display3.bold)}
`;

const SubmittedAt = styled.p`
  display: flex;
  gap: 4px;
  margin: 0;
  color: ${Label.alternative};
  ${typographyCss(Typography.body1Reading.regular)}
`;

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const SectionTitle = styled.h3`
  margin: 0;
  color: ${Label.normal};
  ${typographyCss(Typography.title2.bold)}
`;

const SectionActions = styled.div`
  display: flex;
  gap: 14px;
`;

const ContactField = styled(TextField)`
  max-width: 400px;
`;

const EditCaption = styled.p`
  margin: -12px 0 0;
  color: ${Label.alternative};
  ${typographyCss(Typography.caption1.regular)}
`;

const PortalRow = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
`;

const linkInputCss = css`
  input {
    text-decoration: underline;
    caret-color: transparent;
    cursor: pointer;
    pointer-events: auto;
  }
`;

const FileLink = styled(TextField)`
  flex: 1 0 0;
  min-width: 0;
  ${linkInputCss}
`;

const IconButton = styled.button`
  display: flex;
  flex-shrink: 0;
  padding: 1px;
  border: none;
  background: none;
  color: ${Label.normal};
  cursor: pointer;
`;

const AnswerSection = styled(Section)`
  gap: 32px;
`;

const Answers = styled.div`
  display: flex;
  flex-direction: column;
  gap: 32px;
`;

const AnswerTextarea = styled(Textarea)`
  ${applyFieldHeadingCss}

  textarea {
    field-sizing: content;
    min-height: 146px;
  }
`;

const AnswerField = styled(TextField)`
  ${applyFieldHeadingCss}
`;

const LinkAnswerField = styled(AnswerField)`
  ${linkInputCss}
`;

const Count = styled(CharCount)`
  font-weight: 500;
`;

const ChoiceField = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const ChoiceList = styled.div`
  display: flex;
  flex-direction: column;
`;

// 답변 표시용이라 선택을 바꿀 수 없게 막는다
const ChoiceItem = styled.div<{ $selected: boolean }>`
  padding: 12px 20px;
  opacity: ${(props) => (props.$selected ? 1 : 0.43)};
  pointer-events: none;
`;
