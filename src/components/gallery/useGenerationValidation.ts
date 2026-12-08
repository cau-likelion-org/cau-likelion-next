import { useEffect, useState } from 'react';

import { Generation } from '@@types/request';

// 두 자리 기수를 입력하는 도중(예: "1" → "13") 검증이 앞서 트리거되지 않도록 입력이 멈춘 뒤에만 검증
export const GENERATION_VALIDATION_DELAY = 1500;
// 2021년(9기)부터의 활동만 아카이빙 대상
const MIN_ALLOWED_GENERATION_NUMBER = 9;
export const GENERATION_BEFORE_CUTOFF_MESSAGE = '2021년 이후 사진만 등록이 가능합니다.';
export const GENERATION_NOT_FOUND_MESSAGE = '활동 이력이 없는 기수입니다.\n다시 입력해 주세요.';

// onInvalid는 입력이 멈춘 뒤 새로 오류가 생길 때마다 한 번씩 호출된다
const useGenerationValidation = (
  generation: string,
  generations: Generation[] | undefined,
  onInvalid: (message: string) => void,
) => {
  const [debouncedGeneration, setDebouncedGeneration] = useState(generation);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedGeneration(generation), GENERATION_VALIDATION_DELAY);
    return () => clearTimeout(timer);
  }, [generation]);

  const generationNumber = Number(debouncedGeneration);
  const isBeforeCutoff = debouncedGeneration.length > 0 && generationNumber < MIN_ALLOWED_GENERATION_NUMBER;
  const matchedGeneration = generations?.find((item) => item.number === generationNumber);
  const isNotFound = debouncedGeneration.length > 0 && !isBeforeCutoff && !!generations && !matchedGeneration;
  const generationError = isBeforeCutoff
    ? GENERATION_BEFORE_CUTOFF_MESSAGE
    : isNotFound
      ? GENERATION_NOT_FOUND_MESSAGE
      : '';

  const [prevDebouncedGeneration, setPrevDebouncedGeneration] = useState(debouncedGeneration);
  if (debouncedGeneration !== prevDebouncedGeneration) {
    setPrevDebouncedGeneration(debouncedGeneration);
    if (generationError) onInvalid(generationError);
  }

  return { matchedGeneration, generationError };
};

export default useGenerationValidation;
