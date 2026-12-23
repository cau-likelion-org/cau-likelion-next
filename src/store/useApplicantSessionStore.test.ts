// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { deriveDraftKey, loadApplyDraft, saveApplyDraft } from '@utils/applyDraft';
import useApplicantSessionStore, { ApplicantSession } from './useApplicantSessionStore';

const STORAGE_KEY = 'applicantSession';
const PROFILE = { name: '홍길동', phone: '010-1234-5678', email: 'lion@example.com' };

const createSession = async (): Promise<ApplicantSession> => ({
  profile: PROFILE,
  accessToken: 'applicant-token',
  draftKey: await deriveDraftKey(PROFILE.email, 'password1!'),
});

const resetStore = () =>
  useApplicantSessionStore.setState({ session: null, isDraftChosen: false, isExpired: false, isRestored: false });

const waitForStored = () => vi.waitFor(() => expect(sessionStorage.getItem(STORAGE_KEY)).not.toBeNull());

describe('useApplicantSessionStore', () => {
  beforeEach(resetStore);
  afterEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('저장본을 고른 뒤 다시 로그인하면 다시 고르게 한다', async () => {
    const session = await createSession();
    useApplicantSessionStore.getState().setSession(session);
    useApplicantSessionStore.getState().chooseDraft();
    expect(useApplicantSessionStore.getState().isDraftChosen).toBe(true);

    useApplicantSessionStore.getState().setSession(session);
    expect(useApplicantSessionStore.getState().isDraftChosen).toBe(false);
  });

  it('세션을 지우면 고른 상태와 브라우저 저장본도 함께 지운다', async () => {
    useApplicantSessionStore.getState().setSession(await createSession());
    useApplicantSessionStore.getState().chooseDraft();
    await waitForStored();

    useApplicantSessionStore.getState().clearSession();

    expect(useApplicantSessionStore.getState()).toMatchObject({ session: null, isDraftChosen: false });
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('새로고침해도 같은 세션으로 복원되고, 복원한 키로 임시 저장본을 열 수 있다', async () => {
    const session = await createSession();
    await saveApplyDraft(PROFILE.email, session.draftKey, DRAFT, '2099-01-01T00:00:00Z');
    useApplicantSessionStore.getState().setSession(session);
    useApplicantSessionStore.getState().chooseDraft();
    await vi.waitFor(() => expect(sessionStorage.getItem(STORAGE_KEY)).toContain('"isDraftChosen":true'));

    resetStore();
    await useApplicantSessionStore.getState().restoreSession();

    const restored = useApplicantSessionStore.getState();
    expect(restored).toMatchObject({ isRestored: true, isDraftChosen: true });
    expect(restored.session).toMatchObject({ profile: PROFILE, accessToken: 'applicant-token' });
    expect(await loadApplyDraft(PROFILE.email, restored.session!.draftKey)).toEqual(DRAFT);
  });

  it('방금 로그인한 세션이 있으면 브라우저 저장본으로 덮어쓰지 않는다', async () => {
    sessionStorage.setItem(STORAGE_KEY, 'stale');
    const session = await createSession();
    useApplicantSessionStore.getState().setSession(session);

    await useApplicantSessionStore.getState().restoreSession();

    expect(useApplicantSessionStore.getState().session).toBe(session);
  });

  it('저장본이 깨져 있으면 지우고 로그인하지 않은 상태로 둔다', async () => {
    sessionStorage.setItem(STORAGE_KEY, '{broken');

    await useApplicantSessionStore.getState().restoreSession();

    expect(useApplicantSessionStore.getState()).toMatchObject({ session: null, isRestored: true });
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('만료된 뒤 다시 로그인하면 만료 상태를 지운다', async () => {
    useApplicantSessionStore.getState().setSession(await createSession());
    useApplicantSessionStore.getState().expireSession();
    expect(useApplicantSessionStore.getState().isExpired).toBe(true);

    useApplicantSessionStore.getState().setSession(await createSession());
    expect(useApplicantSessionStore.getState().isExpired).toBe(false);
  });
});

const DRAFT = {
  basic: {
    studentId: '20241234',
    major: '소프트웨어학부',
    grade: '2학년',
    semester: '3',
    enrollmentStatus: '재학',
    referral: '인스타그램',
    part: '프론트엔드',
    interviewSlots: [],
  },
  answers: { texts: { q1: '지원 동기' }, choices: {} },
  hasFiles: false,
};
