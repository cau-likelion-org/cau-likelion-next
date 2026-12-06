import { ReactNode, useState } from 'react';

export interface ToastContent {
  variant: 'positive' | 'negative';
  message: ReactNode;
}

const EMPTY_TOAST: ToastContent = { variant: 'positive', message: '' };

const useToast = (getInitialToast?: () => ToastContent | null) => {
  const [toast, setToast] = useState<ToastContent>(() => getInitialToast?.() ?? EMPTY_TOAST);

  const showToast = (variant: ToastContent['variant'], message: ReactNode) => setToast({ variant, message });

  const hideToast = () => setToast((prev) => ({ ...prev, message: '' }));

  return {
    showToast,
    hideToast,
    toastProps: { variant: toast.variant, text: toast.message, show: !!toast.message, onHidden: hideToast },
  };
};

export default useToast;
