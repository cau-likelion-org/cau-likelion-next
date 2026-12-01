import { ReactNode } from 'react';
import { useRouter } from 'next/router';

import Alert from '@common/alert/Alert';
import useMediaQuery from 'src/hooks/useMediaQuery';
import { MOBILE_DEVICE_MEDIA_QUERY } from '@utils/constant/breakpoint';

export interface WebOnlyGateProps {
  children: ReactNode;
}

// 웹에서만 제공하는 페이지를 휴대폰에서 주소로 직접 열면 페이지 대신 안내를 띄우고, 닫으면 이전 화면으로 돌아간다
const WebOnlyGate = ({ children }: WebOnlyGateProps) => {
  const router = useRouter();
  const isMobileDevice = useMediaQuery(MOBILE_DEVICE_MEDIA_QUERY);

  if (!isMobileDevice) return <>{children}</>;

  // 링크로 바로 열어 돌아갈 기록이 없으면 홈으로 보낸다
  const leave = () => (window.history.length > 1 ? router.back() : router.replace('/'));

  return (
    <Alert
      size="medium"
      heading={'모바일 환경에서 지원하지 않는\n기능입니다.'}
      onDimmerClick={leave}
      actions={[{ label: '닫기', variant: 'primary', onClick: leave }]}
    />
  );
};

export default WebOnlyGate;
