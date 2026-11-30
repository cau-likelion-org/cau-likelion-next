import dynamic from 'next/dynamic';
import styled from 'styled-components';

import Toast from '@common/toast/Toast';
import { ToastWrapper as BaseToastWrapper } from '@common/toast/toastLayout';
import useRecruitModalStore from 'src/store/useRecruitModalStore';
import { media } from '@utils/constant/breakpoint';

// _app에서 모든 페이지에 항상 마운트되므로, step이 바뀌었을 때만 받는다
const RecruitNotifyModal = dynamic(() => import('./RecruitNotifyModal'), { ssr: false });

const RecruitModalRoot = () => {
  const step = useRecruitModalStore((state) => state.step);
  const closeModal = useRecruitModalStore((state) => state.close);
  const toast = useRecruitModalStore((state) => state.toast);
  const clearToast = useRecruitModalStore((state) => state.clearToast);

  return (
    <>
      {step === 'notify' && <RecruitNotifyModal onClose={closeModal} />}
      {toast && (
        <ToastWrapper>
          <Toast variant={toast.variant} text={toast.message} show={!!toast} onHidden={clearToast} />
        </ToastWrapper>
      )}
    </>
  );
};

export default RecruitModalRoot;

// 모바일에서는 헤더가 낮아 토스트를 더 위에 띄운다
const ToastWrapper = styled(BaseToastWrapper)`
  ${media.xs} {
    top: 36px;
  }
`;
