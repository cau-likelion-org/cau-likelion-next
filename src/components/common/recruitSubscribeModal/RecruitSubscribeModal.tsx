import { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import styled from 'styled-components';

import Toast from '@common/toast/Toast';
import { ToastWrapper as BaseToastWrapper } from '@common/toast/toastLayout';
import { ToastContent } from 'src/hooks/useToast';
import { media } from '@utils/constant/breakpoint';

// 버튼을 눌러 모달이 열릴 때만 받는다
const RecruitSubscribeModalContent = dynamic(() => import('./RecruitSubscribeModalContent'), { ssr: false });

interface RecruitSubscribeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const RecruitSubscribeModal = ({ isOpen, onClose }: RecruitSubscribeModalProps) => {
  const [toast, setToast] = useState<ToastContent | null>(null);
  const showToast = useCallback(
    (variant: ToastContent['variant'], message: string) => setToast({ variant, message }),
    [],
  );

  return (
    <>
      {isOpen && <RecruitSubscribeModalContent onClose={onClose} onToast={showToast} />}
      {toast && (
        <ToastWrapper>
          <Toast variant={toast.variant} text={toast.message} show={!!toast} onHidden={() => setToast(null)} />
        </ToastWrapper>
      )}
    </>
  );
};

export default RecruitSubscribeModal;

const ToastWrapper = styled(BaseToastWrapper)`
  ${media.xs} {
    top: 36px;
  }
`;
