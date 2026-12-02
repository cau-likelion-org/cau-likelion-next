import { RefObject, useEffect } from 'react';

// 포털로 띄운 목록처럼 DOM상 떨어진 영역도 안쪽으로 보려면 ref를 배열로 넘긴다
const useOutsideClick = (
  refs: RefObject<HTMLElement> | RefObject<HTMLElement>[],
  onOutsideClick: () => void,
  enabled: boolean,
) => {
  useEffect(() => {
    if (!enabled) return;

    const handleClick = (event: MouseEvent) => {
      const elements = (Array.isArray(refs) ? refs : [refs]).map((ref) => ref.current).filter(Boolean);
      if (elements.length > 0 && !elements.some((element) => element?.contains(event.target as Node))) {
        onOutsideClick();
      }
    };

    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);
};

export default useOutsideClick;
