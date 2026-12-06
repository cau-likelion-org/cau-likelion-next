import { useCallback, useEffect, useRef, useState } from 'react';

import { ApplicantSession } from 'src/store/useApplicantSessionStore';
import {
  ApplyDraft,
  clearApplyDraft,
  isEmptyApplyDraft,
  saveApplyDraft,
  toApplyDraftExpiresAt,
} from '@utils/applyDraft';

const DRAFT_SAVE_DELAY_MS = 500;

interface ApplyDraftAutosaveOptions {
  session: ApplicantSession | null;
  draft: ApplyDraft | null;
  applyEndAt?: Date;
  // 제출을 마쳤거나 불러올지 고르기 전에는 저장하지 않는다
  isPaused: boolean;
}

// 입력이 멈추면 브라우저에 작성 중인 지원서를 저장한다
const useApplyDraftAutosave = ({ session, draft, applyEndAt, isPaused }: ApplyDraftAutosaveOptions) => {
  const expiresAt = applyEndAt && toApplyDraftExpiresAt(applyEndAt);
  // 저장은 차례대로 이어 붙여, 제출할 때 진행 중인 저장이 끝난 뒤 지울 수 있게 한다
  const pendingSaveRef = useRef<(() => Promise<boolean>) | null>(null);
  const savingRef = useRef<Promise<unknown>>(Promise.resolve());
  const isStoppedRef = useRef(false);
  const lastSaveOkRef = useRef(true);
  const [isSaveFailed, setIsSaveFailed] = useState(false);

  const runPendingSave = useCallback(() => {
    const save = pendingSaveRef.current;
    pendingSaveRef.current = null;
    if (!save || isStoppedRef.current) return;
    savingRef.current = savingRef.current.then(save).then((isSaved) => {
      // 실패할 때마다가 아니라 저장되다가 처음 실패했을 때만 알린다
      if (!isSaved && lastSaveOkRef.current) setIsSaveFailed(true);
      lastSaveOkRef.current = isSaved;
    });
  }, []);

  useEffect(() => {
    if (!session || !draft || !expiresAt || isPaused) return;
    pendingSaveRef.current = isEmptyApplyDraft(draft)
      ? () => clearApplyDraft(session.profile.email).then(() => true)
      : () => saveApplyDraft(session.profile.email, session.draftKey, draft, expiresAt);
    const timer = setTimeout(runPendingSave, DRAFT_SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [session, draft, expiresAt, isPaused, runPendingSave]);

  // 입력 직후 다른 페이지로 이동해도 예약된 저장을 버리지 않는다
  useEffect(() => () => runPendingSave(), [runPendingSave]);

  // 제출하면 더 저장하지 않고, 진행 중인 저장이 끝난 뒤 임시저장을 지운다
  const stopAndClear = (email: string) => {
    isStoppedRef.current = true;
    pendingSaveRef.current = null;
    savingRef.current.then(() => clearApplyDraft(email));
  };

  return { isSaveFailed, dismissSaveFailed: () => setIsSaveFailed(false), stopAndClear };
};

export default useApplyDraftAutosave;
