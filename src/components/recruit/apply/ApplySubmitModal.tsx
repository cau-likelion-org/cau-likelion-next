import styled from 'styled-components';

import Modal, { ModalActions, ModalInformation, ModalTitle } from '@common/modal/Modal';
import TextButton from '@common/textButton/TextButton';
import { media } from '@utils/constant/breakpoint';
import { Typography, typographyCss } from '@utils/constant/typography';

const ARIA_LABEL = '제출 후에는 수정 및 재제출이 불가합니다. 제출하시겠습니까?';
const LATE_ARIA_LABEL = '마감 기한이 초과되어 평가 시 불이익이 발생할 수 있습니다. 제출하시겠습니까?';

export interface ApplySubmitModalProps {
  isLate: boolean;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const ApplySubmitModal = ({ isLate, loading, onCancel, onConfirm }: ApplySubmitModalProps) => {
  return (
    <SubmitModal ariaLabel={isLate ? LATE_ARIA_LABEL : ARIA_LABEL} onClose={onCancel}>
      <Information align="center">
        <Title>
          {isLate ? (
            <>
              마감 기한이 초과되어
              <DesktopBreak /> 평가 시<MobileBreak /> 불이익이 발생할 수 있습니다.
            </>
          ) : (
            <>
              제출 후에는
              <MobileBreak /> 수정 및 재제출이 불가합니다.
            </>
          )}
          <br />
          제출하시겠습니까?
        </Title>
      </Information>
      <Actions>
        <TextButton color="assistive" onClick={onCancel}>
          취소
        </TextButton>
        <TextButton loading={loading} onClick={onConfirm}>
          제출하기
        </TextButton>
      </Actions>
    </SubmitModal>
  );
};

export default ApplySubmitModal;

const SubmitModal = styled(Modal)`
  ${media.xs} {
    && {
      border-radius: 16px;
    }
  }
`;

const Information = styled(ModalInformation)`
  ${media.xs} {
    && {
      padding: 28px;
    }
  }
`;

const Title = styled(ModalTitle)`
  ${media.xs} {
    && {
      ${typographyCss(Typography.heading2.bold)}
    }
  }
`;

const Actions = styled(ModalActions)`
  ${media.xs} {
    && {
      padding: 0 28px 20px;
    }
  }
`;

const MobileBreak = styled.br`
  display: none;

  ${media.xs} {
    display: inline;
  }
`;

const DesktopBreak = styled.br`
  ${media.xs} {
    display: none;
  }
`;
