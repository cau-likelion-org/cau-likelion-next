import { ReactNode, RefObject } from 'react';
import styled from 'styled-components';

import Modal, { ModalInformation } from '@common/modal/Modal';
import { Label, Status } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

interface EmailModalLayoutProps {
  ariaLabel: string;
  onClose: () => void;
  actions: ReactNode;
  children: ReactNode;
  modalRef?: RefObject<HTMLDivElement>;
}

const EmailModalLayout = ({ ariaLabel, onClose, actions, children, modalRef }: EmailModalLayoutProps) => (
  <EmailModal size="medium" maxWidth={1040} boxRef={modalRef} ariaLabel={ariaLabel} onClose={onClose}>
    <Information>{children}</Information>
    {actions}
  </EmailModal>
);

export default EmailModalLayout;

export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
`;

export const LargeHeading = styled.p`
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  color: ${Label.neutral};
  ${typographyCss(Typography.title3.bold)}
`;

export const LargeRequired = styled.span`
  color: ${Status.negative};
  ${typographyCss(Typography.title3.bold)}
`;

const EmailModal = styled(Modal)`
  max-height: 90vh;
`;

const Information = styled(ModalInformation)`
  && {
    gap: 42px;
  }
`;
