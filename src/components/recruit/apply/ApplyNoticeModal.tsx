import styled from 'styled-components';

import Button from '@common/button/Button';
import Modal, { ModalActionArea, ModalDescription, ModalInformation, ModalTitle } from '@common/modal/Modal';
import { media } from '@utils/constant/breakpoint';

export interface ApplyNoticeModalProps {
  title: string;
  description: string;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  onClose?: () => void;
}

const ApplyNoticeModal = ({
  title,
  description,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
  onClose = onCancel,
}: ApplyNoticeModalProps) => (
  <Modal size="medium" ariaLabel={title} onClose={onClose}>
    <Information align="center">
      <ModalTitle>{title}</ModalTitle>
      <Description>{description}</Description>
    </Information>
    <ActionArea>
      <Button variant="outlined" color="assistive" onClick={onCancel}>
        {cancelLabel}
      </Button>
      <Button onClick={onConfirm}>{confirmLabel}</Button>
    </ActionArea>
  </Modal>
);

export default ApplyNoticeModal;

const Information = styled(ModalInformation)`
  && {
    gap: 22px;
    padding-bottom: 20px;
  }
`;

// 줄을 나눌 때는 \n을 넣는다
const Description = styled(ModalDescription)`
  white-space: pre-line;
`;

const ActionArea = styled(ModalActionArea)`
  && {
    gap: 12px;
    padding: 12px 28px 40px;

    ${media.xs} {
      padding-bottom: 28px;
    }
  }
`;
