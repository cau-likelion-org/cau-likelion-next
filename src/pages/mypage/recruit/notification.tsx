import { ReactElement, useState } from 'react';
import dynamic from 'next/dynamic';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import styled from 'styled-components';

import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import WebOnlyGate from '@common/pageGate/WebOnlyGate';
import MyPageShell from '@mypage/MyPageShell';
import PageLoadingGate from '@common/pageGate/PageLoadingGate';
import Button from '@common/button/Button';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import RecruitSubscriberSection, { ALL_PART_FILTER } from '@mypage/recruit/notification/RecruitSubscriberSection';
import RecruitTextSection from '@mypage/recruit/notification/RecruitTextSection';
import type { RecruitComposeForm } from '@mypage/recruit/notification/RecruitComposeModal';
import {
  RECRUITMENT_TEXTS_QUERY_KEY,
  createRecruitmentText,
  getSubscriberInterestParts,
  getSubscribers,
  getRecruitmentTexts,
  resendRecruitmentText,
  updateRecruitmentText,
  cancelRecruitmentText,
  RecruitmentTextResponse,
} from 'src/apis/recruitment';
import useToast from 'src/hooks/useToast';
import useRoleGuard from 'src/apis/useRoleGuard';
import useTokenStore from 'src/store/useTokenStore';
import { COMMON_PART_NAME } from '@utils/constant';
import { canManageRecruit } from '@utils/role';
import { Label } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

// 셋 다 특정 상태일 때만 렌더되는 모달이라, 첫 로드 번들 대신 여는 시점에 받는다
const RecruitComposeModal = dynamic(() => import('@mypage/recruit/notification/RecruitComposeModal'), {
  ssr: false,
});
const RecruitTextDetailModal = dynamic(() => import('@mypage/recruit/notification/RecruitTextDetailModal'), {
  ssr: false,
});
const RecruitResendModal = dynamic(() => import('@mypage/recruit/notification/RecruitResendModal'), {
  ssr: false,
});

const MyPageRecruitNotification = () => {
  const tokenState = useTokenStore((state) => state.token);
  const queryClient = useQueryClient();

  const { isAuthorized, isUserProfileError } = useRoleGuard(canManageRecruit);

  const [interestPartFilter, setInterestPartFilter] = useState(ALL_PART_FILTER);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const { data: interestPartOptions } = useQuery({
    queryKey: ['recruitmentInterestParts'],
    queryFn: () => getSubscriberInterestParts(tokenState),
    // 신청 폼의 "공통" 노출 버그로 과거에 "공통"을 관심 파트로 신청한 기록이 남아있을 수 있어 방어적으로 제외
    select: (parts) => parts.filter((part) => part !== COMMON_PART_NAME),
    enabled: isAuthorized,
  });

  const {
    data: subscribers,
    isLoading: isSubscribersLoading,
    isError: isSubscribersError,
  } = useQuery({
    queryKey: ['recruitmentSubscribers', interestPartFilter],
    queryFn: () => getSubscribers(interestPartFilter === ALL_PART_FILTER ? undefined : interestPartFilter, tokenState),
    enabled: isAuthorized,
  });

  const [textPage, setTextPage] = useState(1);
  const {
    data: textPageData,
    isLoading: isTextsLoading,
    isError: isTextsError,
  } = useQuery({
    queryKey: [...RECRUITMENT_TEXTS_QUERY_KEY, textPage],
    queryFn: () => getRecruitmentTexts(tokenState, textPage),
    enabled: isAuthorized,
    placeholderData: keepPreviousData,
  });

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const [isComposeOpen, setIsComposeOpen] = useState(false);

  // 관심 파트 드롭다운으로 좁혀진 현재 목록(subscribers) 전체를 수신자로 선택
  const handleSelectAll = () => {
    setSelectedIds(new Set((subscribers ?? []).map((subscriber) => subscriber.id)));
  };

  const [selectedText, setSelectedText] = useState<RecruitmentTextResponse | null>(null);
  const [isResendReviewOpen, setIsResendReviewOpen] = useState(false);
  const [editingText, setEditingText] = useState<RecruitmentTextResponse | null>(null);
  const [editRecipientIds, setEditRecipientIds] = useState<Set<number>>(new Set());
  const { showToast, toastProps } = useToast();

  const composeMutation = useMutation({
    mutationFn: (form: RecruitComposeForm) =>
      createRecruitmentText({ ...form, subscriberIds: Array.from(selectedIds) }, tokenState),
    onSuccess: (data, form) => {
      queryClient.invalidateQueries({ queryKey: RECRUITMENT_TEXTS_QUERY_KEY });
      setSelectedIds(new Set());
      setIsComposeOpen(false);
      if (form.scheduledSendAt) {
        showToast('positive', '메일이 예약 발송되었습니다.');
      } else {
        setSelectedText(data);
      }
    },
    onError: () => {
      showToast('negative', '메일 예약 발송에 실패했습니다.\n다시 시도해 주세요.');
    },
  });

  const resendMutation = useMutation({
    mutationFn: (id: number) => resendRecruitmentText(id, tokenState),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RECRUITMENT_TEXTS_QUERY_KEY });
      setIsResendReviewOpen(false);
      setSelectedText(null);
      showToast('positive', '발송 실패건을 재발송했습니다.');
    },
    onError: () => {
      showToast('negative', '재발송에 실패했습니다. 다시 시도해 주세요.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (form: RecruitComposeForm) =>
      updateRecruitmentText(editingText!.id, { ...form, subscriberIds: Array.from(editRecipientIds) }, tokenState),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: RECRUITMENT_TEXTS_QUERY_KEY });
      setEditingText(null);
      setSelectedText(data);
      showToast('positive', '메일을 수정했습니다.');
    },
    onError: () => {
      showToast('negative', '메일 수정에 실패했습니다.\n다시 시도해 주세요.');
    },
  });

  const cancelSendMutation = useMutation({
    mutationFn: (id: number) => cancelRecruitmentText(id, tokenState),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RECRUITMENT_TEXTS_QUERY_KEY });
      setEditingText(null);
      setSelectedText(null);
      showToast('positive', '발송을 취소했습니다.');
    },
    onError: () => {
      showToast('negative', '발송 취소에 실패했습니다.\n다시 시도해 주세요.');
    },
  });

  return (
    <>
      <ToastWrapper>
        <Toast {...toastProps} />
      </ToastWrapper>
      {!isAuthorized ? (
        <PageLoadingGate isError={isUserProfileError} />
      ) : (
        <>
          <TitleRow>
            <PageTitle>리크루팅 사전 알림 발송</PageTitle>
            <Button size="small" color="assistive" onClick={() => setIsComposeOpen(true)}>
              메일 작성
            </Button>
          </TitleRow>
          <RecruitSubscriberSection
            subscribers={subscribers ?? []}
            isLoading={isSubscribersLoading}
            isError={isSubscribersError}
            interestPartOptions={interestPartOptions ?? []}
            interestPartFilter={interestPartFilter}
            onInterestPartFilterChange={setInterestPartFilter}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onSelectAll={handleSelectAll}
          />
          <RecruitTextSection
            texts={textPageData?.content ?? []}
            currentPage={textPage}
            totalPage={Math.max(1, textPageData?.totalPages ?? 1)}
            onPageChange={setTextPage}
            isLoading={isTextsLoading}
            isError={isTextsError}
            onSelect={setSelectedText}
          />
        </>
      )}
      {isComposeOpen && (
        <RecruitComposeModal
          recipients={(subscribers ?? [])
            .filter((subscriber) => selectedIds.has(subscriber.id))
            .map((subscriber) => ({ id: subscriber.id, email: subscriber.email }))}
          onRemoveRecipient={toggleSelect}
          onClose={() => {
            setIsComposeOpen(false);
            setSelectedIds(new Set());
          }}
          onSubmit={(form) => composeMutation.mutate(form)}
          isSubmitting={composeMutation.isPending}
        />
      )}
      {selectedText && !editingText && (
        <RecruitTextDetailModal
          text={selectedText}
          onClose={() => setSelectedText(null)}
          onEdit={() => {
            const matchedIds = (subscribers ?? [])
              .filter((subscriber) => selectedText.recipients.some((recipient) => recipient.email === subscriber.email))
              .map((subscriber) => subscriber.id);
            setEditRecipientIds(new Set(matchedIds));
            setEditingText(selectedText);
          }}
          onResend={() => setIsResendReviewOpen(true)}
          isResending={resendMutation.isPending}
        />
      )}
      {editingText && (
        <RecruitComposeModal
          mode="edit"
          submitLabel="저장하기"
          initialValues={{
            title: editingText.title,
            content: editingText.content,
            scheduledSendAt: editingText.scheduledSendAt,
          }}
          recipients={(subscribers ?? [])
            .filter((subscriber) => editRecipientIds.has(subscriber.id))
            .map((subscriber) => ({ id: subscriber.id, email: subscriber.email }))}
          onRemoveRecipient={(id) =>
            setEditRecipientIds((prev) => {
              const next = new Set(prev);
              next.delete(id);
              return next;
            })
          }
          onClose={() => setEditingText(null)}
          onSubmit={(form) => updateMutation.mutate(form)}
          isSubmitting={updateMutation.isPending}
          cancelSend={
            editingText.status === 'SCHEDULED'
              ? {
                  onConfirm: () => cancelSendMutation.mutate(editingText.id),
                  isSubmitting: cancelSendMutation.isPending,
                }
              : undefined
          }
        />
      )}
      {isResendReviewOpen && selectedText && (
        <RecruitResendModal
          title={selectedText.title}
          content={selectedText.content}
          recipients={selectedText.recipients
            .filter((recipient) => recipient.status === 'FAILED')
            .map((recipient) => recipient.email)}
          onClose={() => setIsResendReviewOpen(false)}
          onConfirm={() => resendMutation.mutate(selectedText.id)}
          isSubmitting={resendMutation.isPending}
        />
      )}
    </>
  );
};

MyPageRecruitNotification.getLayout = function getLayout(page: ReactElement) {
  return (
    <LayoutFullWidth>
      <MyPageShell active="recruit-notification">
        <WebOnlyGate>{page}</WebOnlyGate>
      </MyPageShell>
    </LayoutFullWidth>
  );
};

export default MyPageRecruitNotification;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
`;

const PageTitle = styled.p`
  margin: 0;
  color: ${Label.normal};
  ${typographyCss(Typography.heading2.bold)}
`;
