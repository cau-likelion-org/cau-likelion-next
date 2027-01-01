import { ChangeEvent, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';

import ContentBadge from '@common/badge/ContentBadge';
import { FieldDescription } from '@common/fieldStatus/FieldStatus';
import Textarea from '@common/textarea/Textarea';
import { ITEM_BADGE_CONFIG } from '../WeeklyAssignmentCard';
import { AssignmentFileInfo, AssignmentSubmission, formatSubmittedAt } from 'src/apis/assignment';
import { IcCircleClose, IcDocument, IcLink, IcPlus } from '@assets/svg';
import { BackgroundWhite, Black, Fill, Label, Line, Status } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

export type SubmissionFormat = 'file' | 'link';

const FORMAT_LABEL: Record<SubmissionFormat, string> = {
  file: '파일 첨부',
  link: '링크 첨부',
};

const DESCRIPTION_MAX_LENGTH = 300;

const MAX_FILE_SIZE_MB = 100;
const MAX_FILE_SIZE = MAX_FILE_SIZE_MB * 1024 * 1024;

export interface AssignmentSubmitItem {
  id: string;
  name: string;
  description: string;
  format: SubmissionFormat;
}

// 제출에 필요한 입력값 — 새로 고른 파일은 업로드해야 하므로 File 객체 그대로 들고 있고,
// 기존 제출에서 그대로 유지하는 파일은 이미 URL이 있어 재업로드 없이 넘긴다
export interface AssignmentSubmitValue {
  files: File[];
  keptFiles: AssignmentFileInfo[];
  link: string;
  description: string;
}

// 반려된 건은 처음부터 다시 내는 흐름이라 비워두고, 기한 내 자의 수정만 기존 내용을 채운다
const isEditableSubmission = (submission?: AssignmentSubmission) =>
  !!submission && submission.displayStatus !== 'REJECTED';

interface AssignmentSubmitCardProps {
  item: AssignmentSubmitItem;
  submission?: AssignmentSubmission;
  canSubmit?: boolean;
  readOnly?: boolean;
  errorMessage?: string;
  onValidityChange?: (itemId: string, isValid: boolean) => void;
  onDirtyChange?: (itemId: string, isDirty: boolean) => void;
  onValueChange?: (itemId: string, value: AssignmentSubmitValue) => void;
  onFileRejected?: (message: string) => void;
}

const AssignmentSubmitCard = ({
  item,
  submission,
  canSubmit = true,
  readOnly = false,
  errorMessage,
  onValidityChange,
  onDirtyChange,
  onValueChange,
  onFileRejected,
}: AssignmentSubmitCardProps) => {
  const prefill = isEditableSubmission(submission) ? submission : undefined;
  const [files, setFiles] = useState<File[]>([]);
  const [keptFiles, setKeptFiles] = useState<AssignmentFileInfo[]>(
    () => prefill?.files.map(({ fileUrl, originalFilename }) => ({ fileUrl, originalFilename })) ?? [],
  );
  const [link, setLink] = useState(() => prefill?.url ?? '');
  const [description, setDescription] = useState(() => prefill?.content ?? '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isValid = item.format === 'file' ? files.length + keptFiles.length > 0 : link.trim() !== '';

  const isDirty =
    files.length > 0 ||
    keptFiles.length !== (prefill?.files.length ?? 0) ||
    link !== (prefill?.url ?? '') ||
    description !== (prefill?.content ?? '');

  const isEditable = canSubmit && !readOnly;
  const emptyBadge = ITEM_BADGE_CONFIG[canSubmit ? 'BEFORE_SUBMISSION' : 'MISSED'];

  useEffect(() => {
    if (!isEditable) return;
    onValidityChange?.(item.id, isValid);
  }, [item.id, isValid, isEditable, onValidityChange]);

  useEffect(() => {
    if (!isEditable) return;
    onDirtyChange?.(item.id, isDirty);
  }, [item.id, isDirty, isEditable, onDirtyChange]);

  useEffect(() => {
    if (!isEditable) return;
    onValueChange?.(item.id, { files, keptFiles, link, description });
  }, [item.id, files, keptFiles, link, description, isEditable, onValueChange]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      onFileRejected?.(`${MAX_FILE_SIZE_MB}MB 이하의 파일만 첨부할 수 있습니다.`);
      return;
    }
    setFiles((prev) => [...prev, file]);
  };

  const handleFileRemove = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleKeptFileRemove = (index: number) => {
    setKeptFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <Card>
      <Header>
        <ItemName>{item.name}</ItemName>
        <ItemDescription>{item.description}</ItemDescription>
        <FormatFieldWrapper>
          <FormatHeading>제출 형식</FormatHeading>
          <FormatValue>{FORMAT_LABEL[item.format]}</FormatValue>
        </FormatFieldWrapper>
      </Header>

      {isEditable && (
        <AttachmentBox>
          {item.format === 'file' ? (
            <Field>
              <FieldHeading>
                파일 첨부 <Required>*</Required>
              </FieldHeading>
              {keptFiles.map((file, index) => (
                <AttachmentRow key={file.fileUrl}>
                  <AttachmentField>
                    <AttachmentIcon>
                      <IcDocument width={22} height={22} />
                    </AttachmentIcon>
                    <AttachmentText as="a" href={file.fileUrl} target="_blank" rel="noreferrer">
                      {file.originalFilename}
                    </AttachmentText>
                  </AttachmentField>
                  <RemoveButton type="button" aria-label="파일 삭제" onClick={() => handleKeptFileRemove(index)}>
                    <IcCircleClose width={24} height={24} />
                  </RemoveButton>
                </AttachmentRow>
              ))}
              {files.map((file, index) => (
                <AttachmentRow key={`${file.name}-${index}`}>
                  <AttachmentField>
                    <AttachmentIcon>
                      <IcDocument width={22} height={22} />
                    </AttachmentIcon>
                    <AttachmentText>{file.name}</AttachmentText>
                  </AttachmentField>
                  <RemoveButton type="button" aria-label="파일 삭제" onClick={() => handleFileRemove(index)}>
                    <IcCircleClose width={24} height={24} />
                  </RemoveButton>
                </AttachmentRow>
              ))}
              {files.length + keptFiles.length === 0 ? (
                <FilePickerButton type="button" onClick={() => fileInputRef.current?.click()}>
                  파일을 선택해 주세요. (100MB)
                </FilePickerButton>
              ) : (
                <AddButton type="button" onClick={() => fileInputRef.current?.click()}>
                  <IcPlus width={24} height={24} />
                </AddButton>
              )}
              <HiddenFileInput ref={fileInputRef} type="file" onChange={handleFileChange} />
              {errorMessage && (
                <SubmitErrorText $status="negative" role="alert">
                  {errorMessage}
                </SubmitErrorText>
              )}
            </Field>
          ) : (
            <Field>
              <FieldHeading>
                링크 첨부 <Required>*</Required>
              </FieldHeading>
              <AttachmentField>
                <AttachmentIcon>
                  <IcLink width={22} height={22} />
                </AttachmentIcon>
                <LinkInput
                  type="url"
                  placeholder="URL을 입력하세요."
                  value={link}
                  onChange={(event) => setLink(event.target.value)}
                  $hasValue={link.trim() !== ''}
                />
              </AttachmentField>
              {errorMessage && (
                <SubmitErrorText $status="negative" role="alert">
                  {errorMessage}
                </SubmitErrorText>
              )}
            </Field>
          )}

          <Field>
            <FieldHeading>과제 설명</FieldHeading>
            <Textarea
              autoHeight
              placeholder="제출물에 대한 설명을 입력하세요."
              maxLength={DESCRIPTION_MAX_LENGTH}
              value={description}
              onChange={(event) => setDescription(event.target.value.slice(0, DESCRIPTION_MAX_LENGTH))}
              bottomTrailingContent={
                <CharCount>
                  {description.length}/{DESCRIPTION_MAX_LENGTH}
                </CharCount>
              }
            />
          </Field>

          {submission && (
            <InlineStatus>
              <SubmittedAt>{formatSubmittedAt(submission.submittedAt)}</SubmittedAt>
              <ContentBadge
                text={ITEM_BADGE_CONFIG[submission.displayStatus].label}
                color={ITEM_BADGE_CONFIG[submission.displayStatus].color}
                variant="solid"
                size="medium"
              />
            </InlineStatus>
          )}
        </AttachmentBox>
      )}

      {!isEditable && !submission && (
        <SubmissionBox>
          <SubmissionGroup>
            <SubmissionHeader>
              <SubmissionTitle>제출 내역</SubmissionTitle>
              <ContentBadge text={emptyBadge.label} color={emptyBadge.color} variant="solid" size="medium" />
            </SubmissionHeader>
          </SubmissionGroup>
        </SubmissionBox>
      )}

      {!isEditable && submission && (
        <SubmissionBox>
          <SubmissionGroup>
            <SubmissionHeader>
              <SubmissionTitle>제출 내역</SubmissionTitle>
              <SubmissionMeta>
                <SubmittedAt>{formatSubmittedAt(submission.submittedAt)}</SubmittedAt>
                <ContentBadge
                  text={ITEM_BADGE_CONFIG[submission.displayStatus].label}
                  color={ITEM_BADGE_CONFIG[submission.displayStatus].color}
                  variant="solid"
                  size="medium"
                />
              </SubmissionMeta>
            </SubmissionHeader>
            {submission.files.map((file) => (
              <AttachmentField key={file.id}>
                <AttachmentIcon>
                  <IcDocument width={22} height={22} />
                </AttachmentIcon>
                <SubmittedLink href={file.fileUrl} target="_blank" rel="noreferrer">
                  {file.originalFilename}
                </SubmittedLink>
              </AttachmentField>
            ))}
            {submission.url && (
              <AttachmentField>
                <AttachmentIcon>
                  <IcLink width={22} height={22} />
                </AttachmentIcon>
                <SubmittedLink href={submission.url} target="_blank" rel="noreferrer">
                  {submission.url}
                </SubmittedLink>
              </AttachmentField>
            )}
            {submission.content && <SubmittedContent>{submission.content}</SubmittedContent>}
          </SubmissionGroup>

          {submission.rejectionReason && (
            <SubmissionGroup>
              <RejectionHeading>
                반려사유
                {submission.reviewerName && (
                  <>
                    <span>ㅣ</span>운영진 : {submission.reviewerName}
                  </>
                )}
              </RejectionHeading>
              <SubmittedContent>{submission.rejectionReason}</SubmittedContent>
            </SubmissionGroup>
          )}
        </SubmissionBox>
      )}
    </Card>
  );
};

export default AssignmentSubmitCard;

const Card = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 32px;
  width: 100%;
  padding: 32px;
  border: 1px solid ${Line.subtle};
  border-radius: 22px;
  background-color: ${BackgroundWhite.secondary};
`;

const Header = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 24px;
  width: 100%;
`;

const ItemName = styled.p`
  margin: 0;
  color: ${Label.normal};
  ${typographyCss(Typography.title2.bold)}
`;

const ItemDescription = styled.p`
  margin: 0;
  color: ${Black.b900};
  white-space: pre-line;
  ${typographyCss(Typography.heading2.medium)}
`;

const FormatFieldWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 160px;
`;

const FormatHeading = styled.p`
  margin: 0;
  color: ${Label.neutral};
  ${typographyCss(Typography.label1Normal.bold)}
`;

const FormatValue = styled.p`
  margin: 0;
  padding: 12px;
  border: 1px solid ${Line.subtle};
  border-radius: 12px;
  background-color: ${Fill.subtle};
  color: ${Label.alternative};
  ${typographyCss(Typography.body1Normal.regular)}
`;

const SubmissionBox = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 22px;
  width: 100%;
  padding: 22px;
  border-radius: 14px;
  background-color: ${BackgroundWhite.tertiary};
`;

const SubmissionGroup = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
`;

const SubmissionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
`;

const SubmissionTitle = styled.p`
  margin: 0;
  color: ${Label.neutral};
  ${typographyCss(Typography.title3.bold)}
`;

const SubmissionMeta = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
`;

const InlineStatus = styled(SubmissionMeta)`
  align-self: flex-end;
`;

const SubmittedAt = styled.p`
  margin: 0;
  white-space: nowrap;
  color: ${Label.assistive};
  ${typographyCss(Typography.body1Reading.regular)}
`;

const SubmittedLink = styled.a`
  flex: 1 0 0;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: ${Label.normal};
  text-decoration: underline;
  ${typographyCss(Typography.body1Normal.regular)}
`;

const SubmittedContent = styled.p`
  margin: 0;
  width: 100%;
  padding: 12px 16px;
  border: 1px solid ${Line.normal};
  border-radius: 12px;
  white-space: pre-line;
  color: ${Label.normal};
  ${typographyCss(Typography.body1Reading.regular)}
`;

const RejectionHeading = styled.p`
  margin: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  color: ${Label.alternative};
  ${typographyCss(Typography.body1Reading.regular)}
`;

const AttachmentBox = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 22px;
  width: 100%;
  padding: 22px;
  border-radius: 14px;
  background-color: ${BackgroundWhite.tertiary};
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
  width: 100%;
`;

const FieldHeading = styled.p`
  margin: 0;
  color: ${Label.neutral};
  ${typographyCss(Typography.title3.bold)}
`;

const Required = styled.span`
  color: ${Status.negative};
`;

const SubmitErrorText = styled(FieldDescription)`
  margin-top: -12px;
`;

const AttachmentRow = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
  width: 100%;
`;

const AttachmentField = styled.div`
  display: flex;
  flex: 1 0 0;
  width: 100%;
  min-width: 0;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 12px;
  background-color: rgba(255, 255, 255, 0.08);
  box-shadow:
    inset 0 0 0 1px ${Line.normal},
    0 1px 2px -1px rgba(23, 23, 23, 0.1);
`;

const AttachmentIcon = styled.span`
  display: flex;
  flex-shrink: 0;
  color: ${Label.alternative};
`;

const AttachmentText = styled.p`
  margin: 0;
  flex: 1 0 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-decoration: underline;
  color: ${Label.normal};
  ${typographyCss(Typography.body1Normal.regular)}
`;

const LinkInput = styled.input<{ $hasValue: boolean }>`
  flex: 1 0 0;
  min-width: 0;
  padding: 0;
  border: none;
  outline: none;
  background: none;
  text-decoration: ${(props) => (props.$hasValue ? 'underline' : 'none')};
  color: ${Label.normal};
  ${typographyCss(Typography.body1Normal.regular)}

  &::placeholder {
    color: ${Label.alternative};
  }
`;

const RemoveButton = styled.button`
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  background: none;
  color: ${Label.normal};
  cursor: pointer;
`;

const FilePickerButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 12px 28px;
  border: none;
  border-radius: 12px;
  background-color: ${Fill.normal};
  color: ${Label.neutral};
  cursor: pointer;
  ${typographyCss(Typography.body1Normal.medium)}
`;

const AddButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 12px;
  border: none;
  border-radius: 12px;
  background-color: ${Fill.normal};
  color: ${Label.neutral};
  cursor: pointer;
`;

const HiddenFileInput = styled.input`
  display: none;
`;

const CharCount = styled.span`
  color: ${Label.alternative};
  ${typographyCss(Typography.label2.regular)}
`;
