// @vitest-environment jsdom
import { ChangeEvent } from 'react';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import useNumericInput from './useNumericInput';

const changeTo = (value: string) => ({ target: { value } }) as ChangeEvent<HTMLInputElement>;

describe('useNumericInput', () => {
  afterEach(cleanup);

  it('숫자 입력은 상태에 반영한다', () => {
    const { result } = renderHook(() => useNumericInput('1'));

    act(() => result.current[1](changeTo('13')));

    expect(result.current[0]).toBe('13');
  });

  it('숫자가 아닌 글자가 섞인 입력은 무시한다', () => {
    const { result } = renderHook(() => useNumericInput(''));

    act(() => result.current[1](changeTo('123')));
    act(() => result.current[1](changeTo('12a')));

    expect(result.current[0]).toBe('123');
  });

  it('setter로 값을 직접 바꿀 수 있다', () => {
    const { result } = renderHook(() => useNumericInput('1'));

    act(() => result.current[2]('2'));

    expect(result.current[0]).toBe('2');
  });
});
