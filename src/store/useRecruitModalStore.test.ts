import { beforeEach, describe, expect, it } from 'vitest';

import useRecruitModalStore from './useRecruitModalStore';

describe('useRecruitModalStore', () => {
  beforeEach(() => {
    useRecruitModalStore.setState({ isNotifyOpen: false, toast: null });
  });

  it('처음에는 닫혀 있고 토스트가 없다', () => {
    expect(useRecruitModalStore.getState()).toMatchObject({ isNotifyOpen: false, toast: null });
  });

  it('알림 신청 모달을 열고 닫을 수 있다', () => {
    useRecruitModalStore.getState().openNotifyModal();
    expect(useRecruitModalStore.getState().isNotifyOpen).toBe(true);

    useRecruitModalStore.getState().close();
    expect(useRecruitModalStore.getState().isNotifyOpen).toBe(false);
  });

  it('closeWithToast는 모달을 닫으면서 결과 토스트를 예약한다', () => {
    useRecruitModalStore.getState().openNotifyModal();

    useRecruitModalStore.getState().closeWithToast('positive', '알림 신청이 완료되었습니다.');

    expect(useRecruitModalStore.getState()).toMatchObject({
      isNotifyOpen: false,
      toast: { variant: 'positive', message: '알림 신청이 완료되었습니다.' },
    });
  });

  it('showToast는 모달을 연 채로 토스트를 띄운다', () => {
    useRecruitModalStore.getState().openNotifyModal();

    useRecruitModalStore.getState().showToast('negative', '파트 정보를 불러오지 못했습니다.');

    expect(useRecruitModalStore.getState()).toMatchObject({
      isNotifyOpen: true,
      toast: { variant: 'negative', message: '파트 정보를 불러오지 못했습니다.' },
    });
  });

  it('clearToast는 토스트만 지운다', () => {
    useRecruitModalStore.getState().closeWithToast('negative', '신청에 실패했습니다.');

    useRecruitModalStore.getState().clearToast();

    expect(useRecruitModalStore.getState().toast).toBeNull();
  });
});
