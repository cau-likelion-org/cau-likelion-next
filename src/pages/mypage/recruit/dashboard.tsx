import { Fragment, ReactElement, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import styled from 'styled-components';

import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import WebOnlyGate from '@common/pageGate/WebOnlyGate';
import PageLoadingGate from '@common/pageGate/PageLoadingGate';
import TextSelect from '@common/select/TextSelect';
import Tooltip from '@common/tooltip/Tooltip';
import MyPageShell from '@mypage/MyPageShell';
import DistributionPieChart from '@mypage/recruit/dashboard/DistributionPieChart';
import MajorRanking from '@mypage/recruit/dashboard/MajorRanking';
import ReferralBarChart from '@mypage/recruit/dashboard/ReferralBarChart';
import SubmissionTrendChart from '@mypage/recruit/dashboard/SubmissionTrendChart';
import { IcCaretDown } from '@assets/svg';
import { getDashboard, getRounds } from 'src/apis/recruitmentAdmin';
import useRoleGuard from 'src/apis/useRoleGuard';
import useTokenStore from 'src/store/useTokenStore';
import { canManageRecruit } from '@utils/role';
import { formatRatio } from '@utils/recruitDashboard';
import { Black, Label, Orange } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

const STAGE_COLORS = [Orange.o50, Orange.o75, Orange.o100, Orange.o200];

const MyPageRecruitDashboard = () => {
  const tokenState = useTokenStore((state) => state.token);
  const { isAuthorized, isUserProfileError } = useRoleGuard(canManageRecruit);
  const [selectedRoundId, setSelectedRoundId] = useState<number>();

  const roundsQuery = useQuery({
    queryKey: ['recruitRounds'],
    queryFn: () => getRounds(tokenState),
    enabled: isAuthorized,
  });
  const rounds = roundsQuery.data ?? [];
  // 회차 목록은 최근에 만든 회차가 먼저 온다
  const round = rounds.find((item) => item.id === selectedRoundId) ?? rounds[0];

  // 페이지에 들어오거나 새로고침할 때마다 그 시점 기준으로 다시 집계한다
  const dashboardQuery = useQuery({
    queryKey: ['recruitDashboard', round?.id],
    queryFn: () => getDashboard(round?.id ?? 0, tokenState),
    enabled: isAuthorized && !!round,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  if (!isAuthorized) return <PageLoadingGate isError={isUserProfileError} />;

  const dashboard = dashboardQuery.data;
  // 본인 확인을 마친 사람도 없으면 접수 전으로 보고 수치 대신 '-'를 둔다
  const isEmpty = !dashboard || dashboard.stages.identified === 0;
  const stages = [
    { label: '본인확인', count: dashboard?.stages.identified },
    {
      label: '서류 제출',
      count: dashboard?.stages.submitted,
      tooltip: `미제출 ${dashboard?.stages.notSubmitted}명, 지각제출 ${dashboard?.stages.late}명`,
    },
    {
      label: '서류 합격',
      count: dashboard?.stages.documentPassed,
      tooltip: `불합격 ${dashboard?.stages.documentFailed}명`,
    },
    { label: '면접 합격', count: dashboard?.stages.finalPassed, tooltip: `불합격 ${dashboard?.stages.finalFailed}명` },
  ];

  return (
    <Root>
      <TitleRow>
        <Title>리크루팅 대시보드</Title>
        {round && (
          <TextSelect
            ariaLabel="모집 기수"
            options={rounds.map((item) => item.name)}
            value={round.name}
            onChange={(name) => setSelectedRoundId(rounds.find((item) => item.name === name)?.id)}
          />
        )}
      </TitleRow>
      <SummaryCards>
        <SummaryCard>
          <SummaryLabel>전체 지원자</SummaryLabel>
          <SummaryValue>{dashboard?.summary.totalApplicants ?? 0}명</SummaryValue>
        </SummaryCard>
        <SummaryCard>
          <SummaryLabel>전체 경쟁률</SummaryLabel>
          <SummaryValue>{isEmpty ? '-' : formatRatio(dashboard.summary.competitionRate)}</SummaryValue>
        </SummaryCard>
        <SummaryCard>
          <SummaryLabel>본인 확인 대비 제출 전환율</SummaryLabel>
          <SummaryValue>{isEmpty ? '-' : formatRatio(dashboard.summary.conversionRate)}</SummaryValue>
        </SummaryCard>
      </SummaryCards>
      <Section>
        <SectionTitle>단계별 인원</SectionTitle>
        <Stages>
          {stages.map((stage, index) => (
            <Fragment key={stage.label}>
              {index > 0 && <StageArrow aria-hidden width={24} height={24} />}
              <Stage $color={STAGE_COLORS[index]}>
                <StageLabel>{stage.label}</StageLabel>
                <StageValue>{isEmpty ? '-' : `${stage.count}명`}</StageValue>
                {stage.tooltip && !isEmpty && <StageTooltip position="top" align="center" text={stage.tooltip} />}
              </Stage>
            </Fragment>
          ))}
        </Stages>
      </Section>
      <Section>
        <SectionTitle>서류 제출 추이</SectionTitle>
        <SubmissionTrendChart
          dailySubmissions={dashboard?.dailySubmissions.items.map(({ date, count }) => ({ label: date, count })) ?? []}
          isEmpty={isEmpty}
        />
      </Section>
      <Section>
        <SectionTitle>지원자 분포</SectionTitle>
        <Distribution>
          <MajorRanking majors={dashboard?.departments.all ?? []} majorsByPart={dashboard?.departments.byPart ?? {}} />
          <DistributionPieChart label="학년" items={dashboard?.grades ?? []} />
          <DistributionPieChart label="학적" items={dashboard?.enrollments ?? []} />
        </Distribution>
      </Section>
      <Section>
        <SectionTitle>지원 경로 분포</SectionTitle>
        <ReferralBarChart referrals={dashboard?.sources ?? []} />
      </Section>
    </Root>
  );
};

MyPageRecruitDashboard.getLayout = function getLayout(page: ReactElement) {
  return (
    <LayoutFullWidth>
      <MyPageShell active="recruit-dashboard">
        <WebOnlyGate>{page}</WebOnlyGate>
      </MyPageShell>
    </LayoutFullWidth>
  );
};

export default MyPageRecruitDashboard;

const Root = styled.div`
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

const SummaryCards = styled.div`
  display: flex;
  gap: 20px;
`;

const SummaryCard = styled.div`
  display: flex;
  flex: 1 0 0;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 20px;
  border-radius: 14px;
  background-color: ${Orange.o50};
  color: ${Orange.o500};
  white-space: nowrap;
`;

const SummaryLabel = styled.p`
  margin: 0;
  ${typographyCss(Typography.body1Normal.medium)}
`;

const SummaryValue = styled.p`
  margin: 0;
  ${typographyCss(Typography.title2.bold)}
`;

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: 32px;
  padding: 0 14px;
`;

const SectionTitle = styled.h3`
  margin: 0;
  color: ${Black.b900};
  ${typographyCss(Typography.title3.bold)}
`;

const Stages = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
`;

const StageTooltip = styled(Tooltip)`
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  z-index: 10;
  display: none;
  width: max-content;
  transform: translateX(-50%);
`;

const Stage = styled.div<{ $color: string }>`
  position: relative;
  display: flex;
  flex: 1 0 0;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 12px;
  border-radius: 14px;
  background-color: ${(props) => props.$color};
  color: ${Label.normal};
  white-space: nowrap;

  &:hover ${StageTooltip} {
    display: flex;
  }
`;

const StageLabel = styled.p`
  margin: 0;
  ${typographyCss(Typography.body1Normal.medium)}
`;

const StageValue = styled.p`
  margin: 0;
  ${typographyCss(Typography.heading1.bold)}
`;

const StageArrow = styled(IcCaretDown)`
  flex-shrink: 0;
  color: ${Label.alternative};
  transform: rotate(-90deg);
`;

const Distribution = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
`;
