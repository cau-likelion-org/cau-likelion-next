import styled from 'styled-components';

import Modal, { ModalActionArea, ModalInformation } from '@common/modal/Modal';
import TextButton from '@common/textButton/TextButton';
import { AssignmentSubmission } from 'src/apis/assignment';
import { IcDocument, IcDownload, IcLink } from '@assets/svg';
import { BackgroundColor, Label, Line } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

interface AssignmentSubmissionModalProps {
  submission: AssignmentSubmission;
  onClose: () => void;
}

const AssignmentSubmissionModal = ({ submission, onClose }: AssignmentSubmissionModalProps) => {
  return (
    <Modal size="medium" maxWidth={502} ariaLabel="제출물 보기" onClose={onClose}>
      <Information>
        <Field>
          <FieldLabel>과제 설명</FieldLabel>
          <ContentBox>{submission.content}</ContentBox>
        </Field>

        <Resources>
          {submission.url && (
            <ResourceRow>
              <Resource href={submission.url} target="_blank" rel="noopener noreferrer">
                <IcLink width={22} height={22} />
                <ResourceText>{submission.url}</ResourceText>
              </Resource>
            </ResourceRow>
          )}
          {submission.files.map((file) => (
            <ResourceRow key={file.id}>
              <Resource href={file.fileUrl} target="_blank" rel="noopener noreferrer">
                <IcDocument width={22} height={22} />
                <ResourceText>{file.originalFilename}</ResourceText>
              </Resource>
              {/* 서버가 Content-Disposition: attachment로 내려주므로 링크를 여는 것만으로 내려받는다 */}
              <DownloadLink
                href={file.fileUrl}
                download={file.originalFilename}
                aria-label={`${file.originalFilename} 다운로드`}
              >
                <IcDownload width={22} height={22} />
              </DownloadLink>
            </ResourceRow>
          ))}
        </Resources>

        {submission.rejectionReason && (
          <Field>
            <FieldLabel>이전 반려 사유</FieldLabel>
            <ContentBox>{submission.rejectionReason}</ContentBox>
          </Field>
        )}
      </Information>

      <ModalActionArea>
        <TextButton color="primary" onClick={onClose}>
          닫기
        </TextButton>
      </ModalActionArea>
    </Modal>
  );
};

export default AssignmentSubmissionModal;

const Information = styled(ModalInformation)`
  && {
    gap: 22px;
  }
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const FieldLabel = styled.p`
  margin: 0;
  color: ${Label.neutral};
  ${typographyCss(Typography.label1Normal.bold)}
`;

const ContentBox = styled.p`
  margin: 0;
  padding: 12px 16px;
  border: 1px solid ${Line.normal};
  border-radius: 12px;
  box-shadow: 0 1px 2px -1px rgba(23, 23, 23, 0.1);
  color: ${Label.normal};
  white-space: pre-wrap;
  word-break: break-word;
  ${typographyCss(Typography.body1Reading.regular)}
`;

const Resources = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const ResourceRow = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
`;

const Resource = styled.a`
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  border: 1px solid ${Line.normal};
  border-radius: 12px;
  box-shadow: 0 1px 2px -1px rgba(23, 23, 23, 0.1);
  color: ${Label.normal};
  text-decoration: none;
`;

const ResourceText = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-decoration: underline;
  ${typographyCss(Typography.body1Normal.regular)}
`;

const DownloadLink = styled.a`
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  color: ${Label.normal};
`;
