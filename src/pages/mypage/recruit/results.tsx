import { ReactElement, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import styled from 'styled-components';

import LeaveConfirmAlert from '@common/alert/LeaveConfirmAlert';
import EmptyState from '@common/emptyState/EmptyState';
import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import CircularLoading from '@common/loading/CircularLoading';
import LoadingArea from '@common/loading/LoadingArea';
import WebOnlyGate from '@common/pageGate/WebOnlyGate';
import PageLoadingGate from '@common/pageGate/PageLoadingGate';
import Tab from '@common/tab/Tab';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import MyPageShell from '@mypage/MyPageShell';
import ScreeningStageView from '@mypage/recruit/results/ScreeningStageView';
import { SCREENING_QUERY_KEY, ScreeningStage, getScreeningData } from '@mypage/recruit/results/screeningData';
import { ROUND_PARTS_QUERY_KEY, getRoundParts } from 'src/apis/recruitmentAdmin';
import useRoleGuard from 'src/apis/useRoleGuard';
import useLeaveGuard from 'src/hooks/useLeaveGuard';
import useToast from 'src/hooks/useToast';
import useTokenStore from 'src/store/useTokenStore';
import { canManageRecruit } from '@utils/role';
import { Black, Label } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

const STAGE_TABS: { key: ScreeningStage; label: string }[] = [
  { key: 'DOCUMENT', label: '서류 전형' },
  { key: 'FINAL', label: '면접 전형' },
];

const MyPageRecruitResults = () => {
  const { isAuthorized, isUserProfileError } = useRoleGuard(canManageRecruit);
  const tokenState = useTokenStore((state) => state.token);
  const [stage, setStage] = useState<ScreeningStage>('DOCUMENT');
  const { showToast, toastProps } = useToast();
  const [isDirty, setIsDirty] = useState(false);
  const { isConfirmOpen, requestLeave, confirmLeave, cancelLeave } = useLeaveGuard(isDirty);

  // 결과 입력·안내문 API가 현재 회차만 받아 지금은 현재 회차만 보여준다
  const roundPartsQuery = useQuery({
    queryKey: ROUND_PARTS_QUERY_KEY,
    queryFn: () => getRoundParts(tokenState),
    enabled: isAuthorized,
  });
  const generation = roundPartsQuery.data?.generation;
  const screeningQuery = useQuery({
    queryKey: SCREENING_QUERY_KEY,
    queryFn: () => getScreeningData(tokenState),
    enabled: isAuthorized,
  });

  if (!isAuthorized) return <PageLoadingGate isError={isUserProfileError} />;

  return (
    <Wrapper>
      <TitleRow>
        <Title>전형 결과 관리</Title>
        {generation !== undefined && <RoundLabel>{generation}기 모집</RoundLabel>}
      </TitleRow>
      <Tab
        items={STAGE_TABS}
        activeKey={stage}
        onChange={(key) => requestLeave(() => setStage(key as ScreeningStage))}
        size="large"
      />
      {screeningQuery.isPending && (
        <LoadingArea minHeight={300}>
          <CircularLoading size={32} />
        </LoadingArea>
      )}
      {screeningQuery.isError && <Empty variant="error" />}
      {screeningQuery.data &&
        (screeningQuery.data.applicants.length === 0 ? (
          <Empty message="아직 지원자가 없습니다." />
        ) : (
          <ScreeningStageView
            key={stage}
            stage={stage}
            data={screeningQuery.data}
            onToast={(message) => showToast('positive', message)}
            onDirtyChange={setIsDirty}
          />
        ))}
      <ToastWrapper>
        <Toast {...toastProps} />
      </ToastWrapper>
      {isConfirmOpen && <LeaveConfirmAlert onCancel={cancelLeave} onConfirm={confirmLeave} />}
    </Wrapper>
  );
};

MyPageRecruitResults.getLayout = function getLayout(page: ReactElement) {
  return (
    <LayoutFullWidth>
      <MyPageShell active="recruit-results">
        <WebOnlyGate>{page}</WebOnlyGate>
      </MyPageShell>
    </LayoutFullWidth>
  );
};

export default MyPageRecruitResults;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 38px;
  width: 100%;
`;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Title = styled.h2`
  margin: 0;
  color: ${Black.b900};
  ${typographyCss(Typography.title2.bold)}
`;

const RoundLabel = styled.span`
  padding: 4px 0;
  color: ${Label.strong};
  white-space: nowrap;
  ${typographyCss(Typography.headline2.medium)}
`;

const Empty = styled(EmptyState)`
  padding: 120px 0;
`;
