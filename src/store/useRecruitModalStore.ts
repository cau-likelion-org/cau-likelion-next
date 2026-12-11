import { create } from 'zustand';

type RecruitToastVariant = 'positive' | 'negative';

interface RecruitToast {
  variant: RecruitToastVariant;
  message: string;
}

interface RecruitModalStore {
  isNotifyOpen: boolean;
  toast: RecruitToast | null;
  openNotifyModal: () => void;
  close: () => void;
  closeWithToast: (variant: RecruitToastVariant, message: string) => void;
  showToast: (variant: RecruitToastVariant, message: string) => void;
  clearToast: () => void;
}

const useRecruitModalStore = create<RecruitModalStore>((set) => ({
  isNotifyOpen: false,
  toast: null,
  openNotifyModal: () => set({ isNotifyOpen: true }),
  close: () => set({ isNotifyOpen: false }),
  // 신청 결과 토스트는 모달이 닫힌 뒤 랜딩 화면 위에 떠야 해서, 모달을 닫음과 동시에 예약한다
  closeWithToast: (variant, message) => set({ isNotifyOpen: false, toast: { variant, message } }),
  showToast: (variant, message) => set({ toast: { variant, message } }),
  clearToast: () => set({ toast: null }),
}));

export default useRecruitModalStore;
