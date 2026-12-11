import dynamic from 'next/dynamic';
import styled from 'styled-components';

import Toast from '@common/toast/Toast';
import { ToastWrapper as BaseToastWrapper } from '@common/toast/toastLayout';
import useRecruitModalStore from 'src/store/useRecruitModalStore';
import { media } from '@utils/constant/breakpoint';

// _app에서 모든 페이지에 항상 마운트되므로, 모달이 열렸을 때만 받는다
const RecruitSubscribeModal = dynamic(() => import('./RecruitSubscribeModal'), { ssr: false });

const RecruitModalRoot = () => {
  const isNotifyOpen = useRecruitModalStore((state) => state.isNotifyOpen);
  const closeModal = useRecruitModalStore((state) => state.close);
  const toast = useRecruitModalStore((state) => state.toast);
  const clearToast = useRecruitModalStore((state) => state.clearToast);

  return (
    <>
      {isNotifyOpen && <RecruitSubscribeModal onClose={closeModal} />}
      {toast && (
        <ToastWrapper>
          <Toast variant={toast.variant} text={toast.message} show={!!toast} onHidden={clearToast} />
        </ToastWrapper>
      )}
    </>
  );
};

export default RecruitModalRoot;

const ToastWrapper = styled(BaseToastWrapper)`
  ${media.xs} {
    top: 36px;
  }
`;
