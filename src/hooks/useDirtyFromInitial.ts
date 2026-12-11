import { useState } from 'react';

// 처음 렌더할 때의 값을 기준으로 지금 값이 바뀌었는지 판단한다. 저장된 것으로 봐야 하는 변경이 생기면 resetInitial로 기준을 옮긴다
const useDirtyFromInitial = (value: unknown) => {
  const snapshot = JSON.stringify(value);
  const [initialSnapshot, setInitialSnapshot] = useState(snapshot);

  return {
    isDirty: snapshot !== initialSnapshot,
    resetInitial: (nextValue: unknown) => setInitialSnapshot(JSON.stringify(nextValue)),
  };
};

export default useDirtyFromInitial;
