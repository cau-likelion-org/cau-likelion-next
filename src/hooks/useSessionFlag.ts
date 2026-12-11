import { useEffect, useState } from 'react';

// 가입 완료처럼 첫 렌더에서 바로 이동 여부를 정해야 하는 화면을 위해, 표시를 첫 렌더에 읽고 지운다
const useSessionFlag = (flagKey: string) => {
  const [isSet] = useState(() => typeof window !== 'undefined' && sessionStorage.getItem(flagKey) === 'true');

  useEffect(() => {
    if (!isSet) return;
    sessionStorage.removeItem(flagKey);
  }, [isSet, flagKey]);

  return isSet;
};

export default useSessionFlag;
