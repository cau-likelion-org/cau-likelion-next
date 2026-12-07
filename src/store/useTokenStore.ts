import { create } from 'zustand';
import { getStorageItem, removeStorageItem, setStorageItem } from '@utils/localStorage';

export interface AuthTokens {
  access: string | null;
  refresh: string | null;
}

interface TokenStore {
  token: AuthTokens;
  hasHydrated: boolean;
  setToken: (next: AuthTokens | ((prev: AuthTokens) => AuthTokens)) => void;
  hydrate: () => void;
}

const useTokenStore = create<TokenStore>((set, get) => ({
  token: {
    access: null,
    refresh: null,
  },
  hasHydrated: false,
  setToken: (next) => {
    const token = typeof next === 'function' ? next(get().token) : next;

    if (token.access) setStorageItem('access', token.access);
    else removeStorageItem('access');

    if (token.refresh) setStorageItem('refresh', token.refresh);
    else removeStorageItem('refresh');

    set({ token });
  },
  hydrate: () => {
    set({
      token: {
        access: getStorageItem('access'),
        refresh: getStorageItem('refresh'),
      },
      hasHydrated: true,
    });
  },
}));

export default useTokenStore;
