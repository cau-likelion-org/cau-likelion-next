import { Dispatch, SetStateAction, useState } from 'react';

// 서버 데이터를 화면 편집용 값으로 들고 있다가, 조회된 데이터가 바뀌면(최초 로드, 저장 후 재조회) 다시 그 값으로 맞춘다.
// keepDraft가 true인 동안(편집 중)은 사용자가 고친 값을 덮어쓰지 않는다.
const useServerDraft = <T>(
  sources: readonly unknown[],
  build: () => T,
  keepDraft: boolean,
): [T, Dispatch<SetStateAction<T>>, { reset: () => void; isDirty: boolean }] => {
  const [draft, setDraft] = useState(build);
  const [syncedSources, setSyncedSources] = useState(sources);

  if (sources.some((source, index) => source !== syncedSources[index])) {
    setSyncedSources(sources);
    if (!keepDraft) setDraft(build());
  }

  return [
    draft,
    setDraft,
    { reset: () => setDraft(build()), isDirty: JSON.stringify(draft) !== JSON.stringify(build()) },
  ];
};

export default useServerDraft;
