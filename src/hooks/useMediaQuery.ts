import { useSyncExternalStore } from 'react';

// 서버 렌더와 첫 화면에서는 false로 두고, 브라우저에서 조건이 맞으면 바로 다시 그린다
const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    (onChange) => {
      const mediaQueryList = window.matchMedia(query);
      mediaQueryList.addEventListener('change', onChange);
      return () => mediaQueryList.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );

export default useMediaQuery;
