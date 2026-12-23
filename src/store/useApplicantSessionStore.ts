import { create } from 'zustand';

import type { ApplicantProfile } from 'src/apis/recruitment';
import { exportDraftKey, importDraftKey } from '@utils/applyDraft';

// 지원서 작성 중인 지원자와 지원자 토큰, 임시 저장 암호화 키.
// 새로고침해도 로그인이 유지되도록 sessionStorage에 두고, 탭을 닫으면 함께 지워진다
export interface ApplicantSession {
  profile: ApplicantProfile;
  accessToken: string;
  draftKey: CryptoKey;
}

interface StoredApplicantSession {
  profile: ApplicantProfile;
  accessToken: string;
  draftKey: string;
  isDraftChosen: boolean;
}

interface ApplicantSessionStore {
  session: ApplicantSession | null;
  isDraftChosen: boolean;
  isExpired: boolean;
  isRestored: boolean;
  setSession: (session: ApplicantSession) => void;
  chooseDraft: () => void;
  expireSession: () => void;
  clearSession: () => void;
  restoreSession: () => Promise<void>;
}

const STORAGE_KEY = 'applicantSession';

const removeStoredSession = () => {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // 저장소를 쓸 수 없는 환경이면 지울 것도 없다
  }
};

const readStoredSession = async (): Promise<Pick<ApplicantSessionStore, 'session' | 'isDraftChosen'> | null> => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const stored: StoredApplicantSession = JSON.parse(raw);
    return {
      session: {
        profile: stored.profile,
        accessToken: stored.accessToken,
        draftKey: await importDraftKey(stored.draftKey),
      },
      isDraftChosen: stored.isDraftChosen,
    };
  } catch {
    removeStoredSession();
    return null;
  }
};

const useApplicantSessionStore = create<ApplicantSessionStore>((set, get) => {
  const persist = async () => {
    const { session, isDraftChosen } = get();
    if (!session) return;
    try {
      const draftKey = await exportDraftKey(session.draftKey);
      // 키를 내보내는 사이 로그아웃하거나 다른 계정으로 바뀌었으면 쓰지 않는다
      if (get().session !== session) return;
      const stored: StoredApplicantSession = { ...session, draftKey, isDraftChosen };
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // 저장하지 못하면 새로고침할 때 다시 로그인하면 된다
    }
  };

  return {
    session: null,
    isDraftChosen: false,
    isExpired: false,
    isRestored: false,
    setSession: (session) => {
      set({ session, isDraftChosen: false, isExpired: false, isRestored: true });
      void persist();
    },
    chooseDraft: () => {
      set({ isDraftChosen: true });
      void persist();
    },
    expireSession: () => set({ isExpired: true }),
    clearSession: () => {
      set({ session: null, isDraftChosen: false, isExpired: false });
      removeStoredSession();
    },
    // 다른 화면에서 방금 로그인했다면 그 세션을 그대로 쓴다
    restoreSession: async () => {
      if (get().isRestored || get().session) {
        set({ isRestored: true });
        return;
      }
      const restored = await readStoredSession();
      if (get().session) return set({ isRestored: true });
      set({ ...restored, isRestored: true });
    },
  };
});

export default useApplicantSessionStore;
