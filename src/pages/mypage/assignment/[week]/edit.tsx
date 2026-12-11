import { ReactElement, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import EmptyState from '@common/emptyState/EmptyState';
import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import PageLoadingGate from '@common/pageGate/PageLoadingGate';
import WebOnlyGate from '@common/pageGate/WebOnlyGate';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import AssignmentCreateForm, { AssignmentDraft } from '@mypage/assignment/AssignmentCreateForm';
import {
  AssignmentDetail,
  AssignmentWeekGroup,
  createAssignments,
  deleteAssignment,
  getAssignment,
  managedAssignmentsQuery,
  updateAssignment,
} from 'src/apis/assignment';
import useRoleGuard from 'src/apis/useRoleGuard';
import { isAdminRole } from '@utils/role';
import useToast from 'src/hooks/useToast';
import useTokenStore from 'src/store/useTokenStore';

const toDraft = (detail: AssignmentDetail): AssignmentDraft => ({
  assignmentId: detail.id,
  title: detail.title,
  detail: detail.detail,
  endDate: detail.endDate.slice(0, 10),
  type: detail.type,
});

const DRAFT_FIELDS = ['title', 'detail', 'endDate', 'type'] as const;

const AssignmentEditPage = () => {
  const tokenState = useTokenStore((state) => state.token);
  const router = useRouter();
  const queryClient = useQueryClient();

  const week = Number(router.query.week);
  const partId = router.query.partId ? Number(router.query.partId) : null;

  const { userProfile, isAuthorized: isStaff } = useRoleGuard(isAdminRole, { forbiddenPath: '/mypage/assignment' });
  const isOtherPart = partId != null && !!userProfile && partId !== userProfile.partId;

  useEffect(() => {
    if (!isOtherPart) return;
    router.replace({ pathname: `/mypage/assignment/${week}/status`, query: partId != null ? { partId } : undefined });
  }, [isOtherPart, partId, week, router]);

  const assignmentsQuery = managedAssignmentsQuery(tokenState, partId);
  const { data: weekGroups, isError: isWeekGroupsError } = useQuery<AssignmentWeekGroup[]>({
    ...assignmentsQuery,
    enabled: isStaff,
  });
  const assignments = weekGroups?.find((group) => group.week === week)?.assignments ?? [];

  // 목록 API에는 설명/제출형식이 없어 주차의 과제를 단건 조회로 함께 불러온다
  const assignmentIds = assignments.map((assignment) => assignment.assignmentId);
  const { data: fetchedDetails, isError: isDetailsError } = useQuery<AssignmentDetail[]>({
    queryKey: ['assignmentDetails', assignmentIds],
    queryFn: () => Promise.all(assignmentIds.map((id) => getAssignment(tokenState, id))),
    enabled: assignmentIds.length > 0,
  });

  const details = assignmentIds.length === 0 ? [] : fetchedDetails;

  const { showToast, toastProps } = useToast();

  const failureText = (action: string) => (
    <>
      {action}에 실패했습니다.
      <br />
      잠시 후 다시 시도해 주세요.
    </>
  );

  const deleteMutation = useMutation({
    mutationFn: (assignmentId: number) => deleteAssignment(tokenState, assignmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: assignmentsQuery.queryKey });
      showToast('positive', '과제가 삭제되었습니다.');
    },
    onError: () => showToast('negative', failureText('과제 삭제')),
  });

  // 기존 과제는 수정(PUT), 새로 추가한 과제는 생성(POST)
  const saveMutation = useMutation({
    mutationFn: async (drafts: AssignmentDraft[]) => {
      const originals = new Map((details ?? []).map((detail) => [detail.id, toDraft(detail)]));
      const edited = drafts.filter((draft) => {
        if (draft.assignmentId == null) return false;
        const original = originals.get(draft.assignmentId);
        return !original || DRAFT_FIELDS.some((key) => draft[key] !== original[key]);
      });
      const added = drafts.filter((draft) => draft.assignmentId == null);

      await Promise.all(
        edited.map((draft) =>
          updateAssignment(tokenState, draft.assignmentId as number, {
            title: draft.title,
            detail: draft.detail,
            endDate: draft.endDate,
            type: draft.type,
          }),
        ),
      );
      if (added.length > 0) {
        await createAssignments(tokenState, {
          week,
          assignments: added.map(({ title, detail, endDate, type }) => ({ title, detail, endDate, type })),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: assignmentsQuery.queryKey });
      // 제출 현황 페이지에서 토스트로 안내
      sessionStorage.setItem('assignmentEdited', '1');
      router.push({ pathname: `/mypage/assignment/${week}/status`, query: partId != null ? { partId } : undefined });
    },
    onError: () => showToast('negative', failureText('변경사항 저장')),
  });

  // 운영진이 아니면 훅이 리다이렉트하므로 그동안 로딩을 보여준다.
  // weekGroups는 아직 안 왔을 때만 대기 (주차에 과제가 없어도 폼은 열려야 함)
  if (isWeekGroupsError || isDetailsError) return <EmptyState variant="error" />;
  if (!userProfile || !isStaff || isOtherPart || !weekGroups || !details) return <PageLoadingGate />;

  return (
    <>
      <AssignmentCreateForm
        mode="edit"
        partName={userProfile.partName}
        initialWeek={week}
        initialDrafts={details.map(toDraft)}
        submitting={saveMutation.isPending}
        onClose={() =>
          router.push({ pathname: `/mypage/assignment/${week}/status`, query: partId != null ? { partId } : undefined })
        }
        onSubmit={(_week, drafts) => saveMutation.mutate(drafts)}
        onDeleteAssignment={(assignmentId) => deleteMutation.mutate(assignmentId)}
      />
      <ToastWrapper>
        <Toast {...toastProps} />
      </ToastWrapper>
    </>
  );
};

AssignmentEditPage.getLayout = function getLayout(page: ReactElement) {
  return (
    <LayoutFullWidth>
      <WebOnlyGate>{page}</WebOnlyGate>
    </LayoutFullWidth>
  );
};

export default AssignmentEditPage;
