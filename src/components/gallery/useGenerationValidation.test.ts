// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Generation } from '@@types/request';
import useGenerationValidation, {
  GENERATION_BEFORE_CUTOFF_MESSAGE,
  GENERATION_NOT_FOUND_MESSAGE,
  GENERATION_VALIDATION_DELAY,
} from './useGenerationValidation';

const generations: Generation[] = [
  { id: 1, number: 13, year: 2025, status: 'AFTER_ACTIVITY', parts: [] },
  { id: 2, number: 14, year: 2026, status: 'IN_ACTIVITY', parts: [] },
];

const setup = (initial: string, { loaded = true }: { loaded?: boolean } = {}) => {
  const list = loaded ? generations : undefined;
  const onInvalid = vi.fn();
  const hook = renderHook(({ generation }) => useGenerationValidation(generation, list, onInvalid), {
    initialProps: { generation: initial },
  });
  return { ...hook, onInvalid };
};

describe('useGenerationValidation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('입력이 멈추기 전에는 검증하지 않고, 멈춘 뒤 9기 미만이면 오류를 한 번 알린다', () => {
    const { result, rerender, onInvalid } = setup('');
    rerender({ generation: '8' });
    expect(result.current.generationError).toBe('');

    act(() => vi.advanceTimersByTime(GENERATION_VALIDATION_DELAY));
    expect(result.current.generationError).toBe(GENERATION_BEFORE_CUTOFF_MESSAGE);
    expect(onInvalid).toHaveBeenCalledTimes(1);
    expect(onInvalid).toHaveBeenCalledWith(GENERATION_BEFORE_CUTOFF_MESSAGE);

    rerender({ generation: '8' });
    expect(onInvalid).toHaveBeenCalledTimes(1);
  });

  it('두 자리 기수를 입력하는 도중의 값으로는 검증하지 않는다', () => {
    const { result, rerender, onInvalid } = setup('');
    rerender({ generation: '1' });
    act(() => vi.advanceTimersByTime(GENERATION_VALIDATION_DELAY / 2));
    rerender({ generation: '13' });
    act(() => vi.advanceTimersByTime(GENERATION_VALIDATION_DELAY));

    expect(onInvalid).not.toHaveBeenCalled();
    expect(result.current.matchedGeneration?.id).toBe(1);
  });

  it('목록에 없는 기수면 활동 이력이 없다고 알린다', () => {
    const { result, rerender, onInvalid } = setup('');
    rerender({ generation: '20' });
    act(() => vi.advanceTimersByTime(GENERATION_VALIDATION_DELAY));

    expect(result.current.generationError).toBe(GENERATION_NOT_FOUND_MESSAGE);
    expect(onInvalid).toHaveBeenCalledWith(GENERATION_NOT_FOUND_MESSAGE);
  });

  it('기수 목록을 아직 못 받았으면 없는 기수로 판단하지 않는다', () => {
    const { result, rerender, onInvalid } = setup('', { loaded: false });
    rerender({ generation: '20' });
    act(() => vi.advanceTimersByTime(GENERATION_VALIDATION_DELAY));

    expect(result.current.generationError).toBe('');
    expect(onInvalid).not.toHaveBeenCalled();
  });

  it('수정 화면처럼 처음부터 값이 있으면 바로 해당 기수를 찾는다', () => {
    const { result } = setup('14');
    expect(result.current.matchedGeneration?.id).toBe(2);
    expect(result.current.generationError).toBe('');
  });
});
