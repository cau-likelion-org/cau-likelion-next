import { ReactElement, useCallback, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import styled from 'styled-components';

import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import BackHeader from '@common/header/BackHeader';
import Button from '@common/button/Button';
import EmptyState from '@common/emptyState/EmptyState';
import CircularLoading from '@common/loading/CircularLoading';
import LoadingArea from '@common/loading/LoadingArea';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import AssignmentSubmitCard, {
  AssignmentSubmitItem,
  AssignmentSubmitValue,
} from '@mypage/assignment/week/AssignmentSubmitCard';
import {
  MY_ASSIGNMENTS_QUERY_KEY,
  MY_ASSIGNMENT_HISTORY_QUERY_KEY,
  MyAssignmentHistoryWeekGroup,
  canSubmitAssignment,
  formatDueDate,
  getMyAssignmentHistory,
  resolveAssignmentActionLabel,
  submitAssignment,
} from 'src/apis/assignment';
import { uploadFile } from 'src/apis/upload';
import {
  AssignmentBatchItem,
  resolveUnknownSubmissions,
  submissionFingerprint,
  submitAssignmentBatch,
} from 'src/apis/assignmentSubmit';
import useTokenStore from 'src/store/useTokenStore';
import useLoginRequired from 'src/hooks/useLoginRequired';
import useToast from 'src/hooks/useToast';
import { Black, Label } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';
import { containerCss, media } from '@utils/constant/breakpoint';

const AssignmentSubmit = () => {
  const tokenState = useTokenStore((state) => state.token);
  const router = useRouter();
  const queryClient = useQueryClient();
  const week = Number(router.query.week);

  const isViewMode = router.query.mode === 'view';

  const [validityMap, setValidityMap] = useState<Record<string, boolean>>({});
  const [dirtyMap, setDirtyMap] = useState<Record<string, boolean>>({});
  // 입력값은 렌더에 쓰지 않고 제출 시점에만 읽으므로 ref에 모은다 (매 타이핑마다 리렌더 방지)
  const valueMapRef = useRef<Record<string, AssignmentSubmitValue>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  // 재시도 때 이미 올라간 파일을 다시 올리지 않도록 파일별 업로드 URL을 기억한다
  const uploadCacheRef = useRef(new Map<File, string>());
  // 제출 실패 사유는 과제별로 해당 카드의 첨부 영역 아래에 표시한다
  const [submitErrors, setSubmitErrors] = useState<Record<string, string>>({});
  const [retryIds, setRetryIds] = useState<string[] | null>(null);
  const { showToast, toastProps } = useToast();

  useLoginRequired();

  const {
    data: weekGroups,
    isPending: isWeekGroupsPending,
    isError: isWeekGroupsError,
  } = useQuery<MyAssignmentHistoryWeekGroup[]>({
    queryKey: [...MY_ASSIGNMENT_HISTORY_QUERY_KEY, week],
    queryFn: () => getMyAssignmentHistory(tokenState, week),
    enabled: !!tokenState.access && Number.isFinite(week),
  });
  const weekGroup = weekGroups?.find((group) => group.week === week);

  // 목록에서 마감일이 같은 과제끼리 묶어 넘어오므로 그 카드에 속한 과제만 다룬다 (ids가 없으면 주차 전체)
  const idsParam = typeof router.query.ids === 'string' ? router.query.ids.split(',') : null;
  const cardAssignments = (weekGroup?.assignments ?? []).filter(
    (assignment) => !idsParam || idsParam.includes(String(assignment.assignmentId)),
  );

  const entries = cardAssignments
    .filter((assignment) => !retryIds || retryIds.includes(String(assignment.assignmentId)))
    .map((assignment) => {
      const latestSubmission = assignment.submissions[0];
      return {
        item: {
          id: String(assignment.assignmentId),
          name: assignment.title,
          description: assignment.detail,
          format: assignment.type === 'FILE' ? 'file' : 'link',
        } as AssignmentSubmitItem,
        submission: latestSubmission,
        canSubmit: canSubmitAssignment(latestSubmission?.displayStatus ?? 'BEFORE_SUBMISSION', assignment.endDate),
      };
    });

  const submittableEntries = entries.filter((entry) => entry.canSubmit);

  const dueDate = cardAssignments[0]?.endDate ?? null;

  const handleClose = () => router.push('/mypage/assignment');

  const handleValidityChange = useCallback((itemId: string, isValid: boolean) => {
    setValidityMap((prev) => (prev[itemId] === isValid ? prev : { ...prev, [itemId]: isValid }));
  }, []);

  const handleDirtyChange = useCallback((itemId: string, isDirty: boolean) => {
    setDirtyMap((prev) => (prev[itemId] === isDirty ? prev : { ...prev, [itemId]: isDirty }));
  }, []);

  const handleValueChange = useCallback((itemId: string, value: AssignmentSubmitValue) => {
    valueMapRef.current[itemId] = value;
  }, []);

  const actionLabel = resolveAssignmentActionLabel(
    submittableEntries.map((entry) => ({
      status: entry.submission?.displayStatus ?? 'BEFORE_SUBMISSION',
      submitted: !!entry.submission,
    })),
  );

  const isSubmitEnabled =
    submittableEntries.length > 0 &&
    submittableEntries.every((entry) => validityMap[entry.item.id]) &&
    submittableEntries.some((entry) => dirtyMap[entry.item.id]);

  const fetchLatestFingerprints = async () => {
    try {
      const groups = await queryClient.fetchQuery({
        queryKey: [...MY_ASSIGNMENT_HISTORY_QUERY_KEY, week],
        queryFn: () => getMyAssignmentHistory(tokenState, week),
        staleTime: 0,
      });
      const assignments = groups.find((group) => group.week === week)?.assignments ?? [];
      return Object.fromEntries(
        assignments.map((assignment) => [
          String(assignment.assignmentId),
          submissionFingerprint(assignment.submissions[0]),
        ]),
      );
    } catch {
      return null;
    }
  };

  const handleSubmit = async () => {
    // isSubmitting은 다음 렌더에야 버튼을 막으므로, 같은 틱의 연타는 ref로 막는다
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitErrors({});

    const items: AssignmentBatchItem[] = submittableEntries.flatMap(({ item }) => {
      const value = valueMapRef.current[item.id];
      return value ? [{ id: item.id, format: item.format, value }] : [];
    });
    const before = Object.fromEntries(
      submittableEntries.map((entry) => [entry.item.id, submissionFingerprint(entry.submission)]),
    );

    const result = await submitAssignmentBatch(items, {
      upload: (file) => uploadFile(tokenState, 'ASSIGNMENT', file).then((res) => res.url),
      submit: (assignmentId, payload) => submitAssignment(tokenState, assignmentId, payload),
      uploadCache: uploadCacheRef.current,
    });

    // 응답 없이 끊긴 건은 다시 보내기 전에 서버 이력으로 반영 여부를 확인한다
    const failed = { ...result.failed };
    if (result.unknownIds.length > 0) {
      const latest = await fetchLatestFingerprints();
      Object.assign(failed, resolveUnknownSubmissions(result.unknownIds, before, latest).failed);
    }

    submittingRef.current = false;
    setIsSubmitting(false);
    queryClient.invalidateQueries({ queryKey: MY_ASSIGNMENTS_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: MY_ASSIGNMENT_HISTORY_QUERY_KEY });

    const failedIds = Object.keys(failed);
    if (failedIds.length > 0) {
      setSubmitErrors(failed);
      setRetryIds(failedIds);
      return;
    }
    sessionStorage.setItem('assignmentSubmitted', actionLabel === '수정하기' ? 'edited' : '1');
    handleClose();
  };

  return (
    <Wrapper>
      <BackHeader label="과제 목록으로 돌아가기" onClick={handleClose} />
      <SubmitPageContent>
        <Content>
          <SessionRow>
            <SessionTitle>{week}주차 세션 과제</SessionTitle>
            {dueDate && (
              <DueDate>
                마감일 <span>ㅣ</span> {formatDueDate(dueDate)}
              </DueDate>
            )}
          </SessionRow>
          {isWeekGroupsPending && (
            <LoadingArea minHeight={300}>
              <CircularLoading size={32} />
            </LoadingArea>
          )}
          {isWeekGroupsError && <EmptyState variant="error" />}
          {entries.map(({ item, submission, canSubmit }) => (
            <AssignmentSubmitCard
              key={item.id}
              item={item}
              submission={submission}
              canSubmit={canSubmit}
              readOnly={isViewMode}
              errorMessage={submitErrors[item.id]}
              onValidityChange={handleValidityChange}
              onDirtyChange={handleDirtyChange}
              onValueChange={handleValueChange}
              onFileRejected={(message) => showToast('negative', message)}
            />
          ))}
        </Content>

        {/* 제출 가능한 과제가 하나도 없으면(승인 대기·제출 완료) 제출 내역만 보여준다 */}
        {!isViewMode && submittableEntries.length > 0 && (
          <SubmitButtonWrapper>
            <Button size="large" disabled={!isSubmitEnabled || isSubmitting} onClick={handleSubmit}>
              {actionLabel ?? '제출하기'}
            </Button>
          </SubmitButtonWrapper>
        )}
      </SubmitPageContent>

      <ToastWrapper>
        <Toast {...toastProps} />
      </ToastWrapper>
    </Wrapper>
  );
};

AssignmentSubmit.getLayout = function getLayout(page: ReactElement) {
  return <LayoutFullWidth>{page}</LayoutFullWidth>;
};

export default AssignmentSubmit;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  ${containerCss}
  padding-bottom: 80px;
`;

const SubmitPageContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 80px;
  width: 100%;
`;

const Content = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 42px;
  width: 100%;
`;

const SessionRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
`;

const SessionTitle = styled.p`
  margin: 0;
  color: ${Black.b900};
  ${typographyCss(Typography.display3.bold)}
`;

const DueDate = styled.p`
  margin: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  color: ${Label.alternative};
  ${typographyCss(Typography.body1Reading.regular)}
`;

const SubmitButtonWrapper = styled.div`
  width: 360px;

  button {
    width: 100%;
  }

  ${media.mobileDevice} {
    display: none;
  }
`;
