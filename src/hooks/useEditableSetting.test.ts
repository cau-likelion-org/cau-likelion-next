// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import useEditableSetting from './useEditableSetting';

const setup = (startEditing = false) => {
  const onDirtyChange = vi.fn();
  const hook = renderHook(() => useEditableSetting({ title: '공고' }, { startEditing, onDirtyChange }));
  return { ...hook, onDirtyChange };
};

describe('useEditableSetting', () => {
  afterEach(cleanup);

  it('저장된 값이 있으면 읽기 전용으로 시작하고 [수정]을 누르면 편집한다', () => {
    const { result } = setup();
    expect(result.current.isEditing).toBe(false);

    act(() => result.current.startEdit());

    expect(result.current.isEditing).toBe(true);
  });

  it('값을 바꾸면 미저장 변경을 알린다', () => {
    const { result, onDirtyChange } = setup(true);
    expect(result.current.isDirty).toBe(false);

    act(() => result.current.setValues({ title: '수정한 공고' }));

    expect(result.current.isDirty).toBe(true);
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
  });

  it('바꾼 값을 저장된 값과 같게 되돌리면 미저장 변경이 없다', () => {
    const { result } = setup(true);
    act(() => result.current.setValues({ title: '수정한 공고' }));

    act(() => result.current.setValues({ title: '공고' }));

    expect(result.current.isDirty).toBe(false);
  });

  it('저장하면 그 값을 저장된 값으로 삼고 편집을 끝낸다', () => {
    const { result, onDirtyChange } = setup(true);
    act(() => result.current.setValues({ title: '수정한 공고' }));

    act(() => result.current.finishSave({ title: '서버가 돌려준 공고' }));

    expect(result.current).toMatchObject({
      values: { title: '서버가 돌려준 공고' },
      savedValues: { title: '서버가 돌려준 공고' },
      isEditing: false,
    });
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
  });

  it('취소하면 저장된 값으로 되돌리고 편집을 끝낸다', () => {
    const { result, onDirtyChange } = setup(true);
    act(() => result.current.setValues({ title: '수정한 공고' }));

    act(() => result.current.cancelEdit());

    expect(result.current).toMatchObject({ values: { title: '공고' }, isEditing: false });
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
  });
});
