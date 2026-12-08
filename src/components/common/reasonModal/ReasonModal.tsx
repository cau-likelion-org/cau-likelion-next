import { useState } from 'react';
import styled from 'styled-components';

import Modal, { ModalActionArea, ModalDescription, ModalInformation, ModalTitle } from '@common/modal/Modal';
import TextButton from '@common/textButton/TextButton';
import { Label, Line } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

export interface ReasonModalProps {
  title: string;
  description: string;
  cancelLabel: string;
  confirmLabel: string;
  initialReason?: string;
  singleLine?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

const toSingleLine = (value: string) => value.replace(/[\r\n]+/g, ' ');

const ReasonModal = ({
  title,
  description,
  cancelLabel,
  confirmLabel,
  initialReason = '',
  singleLine = false,
  onClose,
  onConfirm,
}: ReasonModalProps) => {
  const [reason, setReason] = useState(initialReason);
  const canConfirm = reason.trim().length > 0;

  return (
    <Modal ariaLabel={title} onClose={onClose}>
      <Information>
        <ModalTitle>{title}</ModalTitle>
        <ModalDescription>{description}</ModalDescription>
        <ReasonInput
          value={reason}
          placeholder="텍스트를 입력해 주세요."
          onChange={(event) => setReason(singleLine ? toSingleLine(event.target.value) : event.target.value)}
          onKeyDown={(event) => {
            if (singleLine && event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault();
          }}
        />
      </Information>
      <ModalActionArea>
        <TextButton color="assistive" onClick={onClose}>
          {cancelLabel}
        </TextButton>
        <TextButton disabled={!canConfirm} onClick={() => onConfirm(reason.trim())}>
          {confirmLabel}
        </TextButton>
      </ModalActionArea>
    </Modal>
  );
};

export default ReasonModal;

const Information = styled(ModalInformation)`
  && {
    gap: 12px;
  }
`;

const ReasonInput = styled.textarea`
  box-sizing: border-box;
  height: 80px;
  padding: 12px 16px;
  border: 1px solid ${Line.normal};
  border-radius: 12px;
  box-shadow: 0 1px 2px -1px rgba(23, 23, 23, 0.1);
  resize: none;
  color: ${Label.normal};
  ${typographyCss(Typography.body1Normal.regular)}

  &::placeholder {
    color: ${Label.assistive};
  }

  &:focus {
    outline: none;
    border-color: ${Label.normal};
  }
`;
