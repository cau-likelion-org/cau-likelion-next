import styled from 'styled-components';

import Modal, { ModalActionArea, ModalDescription, ModalInformation, ModalSize, ModalTitle } from '@common/modal/Modal';
import TextButton from '@common/textButton/TextButton';

export type AlertActionVariant = 'primary' | 'assistive';

export interface AlertAction {
  label: string;
  onClick: () => void;
  variant?: AlertActionVariant;
  disabled?: boolean;
}

export interface AlertProps {
  className?: string;
  size?: ModalSize;
  align?: 'left' | 'center';
  // 줄을 나눌 때는 \n을 넣는다
  heading?: string;
  body?: string;
  actions: AlertAction[];
  onDimmerClick?: () => void;
}

const Alert = ({ className, size = 'small', align = 'left', heading, body, actions, onDimmerClick }: AlertProps) => (
  <Modal
    className={className}
    size={size}
    role="alertdialog"
    ariaLabel={heading ?? body ?? ''}
    onClose={onDimmerClick ?? (() => {})}
  >
    <Information align={align} $size={size}>
      {heading && <Heading>{heading}</Heading>}
      {body && <ModalDescription>{body}</ModalDescription>}
    </Information>
    <ModalActionArea>
      {actions.map((action) => (
        <TextButton
          key={action.label}
          color={action.variant ?? 'assistive'}
          disabled={action.disabled}
          onClick={action.onClick}
        >
          {action.label}
        </TextButton>
      ))}
    </ModalActionArea>
  </Modal>
);

export default Alert;

const Information = styled(ModalInformation)<{ $size: ModalSize }>`
  && {
    gap: ${(props) => (props.$size === 'small' ? 6 : 8)}px;
  }
`;

const Heading = styled(ModalTitle)`
  white-space: pre-line;
`;
