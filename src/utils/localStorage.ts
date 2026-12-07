const hasWindow = () => typeof window !== 'undefined';

export const getStorageItem = (key: string) => (hasWindow() ? localStorage.getItem(key) : null);

export const setStorageItem = (key: string, item: string) => {
  if (hasWindow()) localStorage.setItem(key, item);
};

export const removeStorageItem = (key: string) => {
  if (hasWindow()) localStorage.removeItem(key);
};
