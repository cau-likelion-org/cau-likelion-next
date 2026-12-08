import { useState } from 'react';

import useNotifyDirtyChange from './useNotifyDirtyChange';

// 저장된 값과 편집 중인 값을 나눠 들고, [수정] → [저장]/[취소] 흐름과 미저장 변경 알림을 맡는다
const useEditableSetting = <T>(
  initialValues: T,
  { startEditing, onDirtyChange }: { startEditing: boolean; onDirtyChange?: (isDirty: boolean) => void },
) => {
  const [values, setValues] = useState(initialValues);
  const [savedValues, setSavedValues] = useState(initialValues);
  const [isEditing, setIsEditing] = useState(startEditing);
  const isDirty = JSON.stringify(values) !== JSON.stringify(savedValues);
  useNotifyDirtyChange(isDirty, onDirtyChange);

  const startEdit = () => setIsEditing(true);

  const finishSave = (nextValues: T) => {
    setValues(nextValues);
    setSavedValues(nextValues);
    setIsEditing(false);
  };

  const cancelEdit = () => {
    setValues(savedValues);
    setIsEditing(false);
  };

  return { values, setValues, savedValues, isDirty, isEditing, startEdit, finishSave, cancelEdit };
};

export default useEditableSetting;
