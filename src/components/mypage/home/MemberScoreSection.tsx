import { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import styled from 'styled-components';

import LinearLoading from '@common/loading/LinearLoading';
import LoadingArea from '@common/loading/LoadingArea';
import ListboxSelect from '@common/select/ListboxSelect';
import EmptyState from '@common/emptyState/EmptyState';
import { UserProfile } from '@@types/request';
import { getMemberScores } from 'src/apis/score';
import useTokenStore from 'src/store/useTokenStore';
import { COMMON_PART_NAME } from '@utils/constant';
import { comparePartNames, comparePartThenName, toGenerationLabel } from '@utils/index';
import { BackgroundColor, Black, Label, Line, Orange } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';
import { media, MobileNavBarHeight, NavBarHeight } from '@utils/constant/breakpoint';

const ALL_OPTION = '전체';

/**
 * 아기사자 출결/과제 현황 (운영진·회장·관리자 공용)
 * 조회 범위는 서버가 역할로 판단한다 — 운영진은 본인 파트, 회장/관리자는 전체.
 * 기수·파트 구분은 응답 목록을 프론트에서 필터링해 보여준다.
 * 기수는 모두 현재 기수로 고정되고, 운영진은 파트도 본인 파트로 고정되어 바꿀 수 없다.
 */
const MemberScoreSection = ({ userProfile }: { userProfile: UserProfile }) => {
  const tokenState = useTokenStore((state) => state.token);
  const isFixedScope = userProfile.role === 'STAFF';

  const { data, isLoading, isError } = useQuery({
    queryKey: ['memberScores'],
    queryFn: () => getMemberScores(tokenState),
    enabled: !!tokenState.access,
  });
  const scores = useMemo(() => data ?? [], [data]);

  // 목록이 비면 빈 값 대신 '전체'로 보이도록
  const latestGenerationNumber = scores.length > 0 ? Math.max(...scores.map((score) => score.generationNumber)) : null;
  const currentGeneration = latestGenerationNumber != null ? toGenerationLabel(latestGenerationNumber) : ALL_OPTION;

  const matchesGeneration = (generationNumber: number) =>
    currentGeneration === ALL_OPTION || toGenerationLabel(generationNumber) === currentGeneration;

  const partOptions = useMemo(() => {
    const parts = scores
      .filter((score) => matchesGeneration(score.generationNumber))
      .map((score) => score.partName)
      .filter((partName) => partName !== COMMON_PART_NAME);
    return [ALL_OPTION, ...Array.from(new Set(parts)).sort(comparePartNames)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scores, currentGeneration]);
  const [selectedPart, setSelectedPart] = useState(ALL_OPTION);
  const headerScrollRef = useRef<HTMLDivElement>(null);
  // 운영진은 본인 파트 고정
  const currentPart = isFixedScope ? userProfile.partName : selectedPart;

  const rows = scores
    .filter(
      (score) =>
        matchesGeneration(score.generationNumber) && (currentPart === ALL_OPTION || score.partName === currentPart),
    )
    .sort(comparePartThenName);

  return (
    <Section>
      <SectionTitle>아기사자 출결/과제 현황</SectionTitle>

      {isLoading ? (
        <LoadingArea minHeight={300}>
          <LinearLoading />
        </LoadingArea>
      ) : isError ? (
        <EmptyState variant="error" />
      ) : (
        <>
          <FilterRow>
            <FilterSelect
              heading="기수 구분"
              ariaLabel="기수 선택"
              value={currentGeneration}
              options={[currentGeneration]}
              onChange={() => {}}
              disabled
              readOnly
            />
            <FilterSelect
              heading="파트 구분"
              ariaLabel="파트 선택"
              value={currentPart}
              options={partOptions}
              onChange={setSelectedPart}
              disabled={isFixedScope}
            />
          </FilterRow>

          <Table>
            <HeaderScroll ref={headerScrollRef}>
              <HeaderRow>
                <HeadCell $width={90}>아기사자</HeadCell>
                <HeadCell $width={50}>기수</HeadCell>
                <HeadCell $width={92}>파트</HeadCell>
                <HeadCell $width={50}>지각</HeadCell>
                <HeadCell $width={50}>결석</HeadCell>
                <HeadCell $width={63}>무단결석</HeadCell>
                <HeadCell $width={63}>지각제출</HeadCell>
                <HeadCell $width={50}>미제출</HeadCell>
                <HeadCell $width={80} $sticky>
                  총점
                </HeadCell>
              </HeaderRow>
            </HeaderScroll>

            <BodyScroll
              onScroll={(event) => {
                if (headerScrollRef.current) headerScrollRef.current.scrollLeft = event.currentTarget.scrollLeft;
              }}
            >
              <Body>
                {rows.map((score) => (
                  <Row key={score.memberId}>
                    <Name>{score.name}</Name>
                    <Value $width={50} $center>
                      {score.generationNumber}
                    </Value>
                    <Value $width={92}>{score.partName}</Value>
                    <CountCell width={50} value={score.lateCount} />
                    <CountCell width={50} value={score.absentCount} />
                    <CountCell width={63} value={score.unauthorizedAbsentCount} />
                    <CountCell width={63} value={score.lateSubmitCount} />
                    <CountCell width={50} value={score.missedCount} />
                    <Total>{score.total}점</Total>
                  </Row>
                ))}
              </Body>
            </BodyScroll>
          </Table>
        </>
      )}
    </Section>
  );
};

export default MemberScoreSection;

const CountCell = ({ width, value }: { width: number; value: number }) => (
  <Value $width={width} $center $highlight={value > 0}>
    {value}회
  </Value>
);

const Section = styled.section`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
  /* 표(min-width 880px)가 페이지 폭을 밀어내지 않도록 */
  min-width: 0;
`;

const SectionTitle = styled.h2`
  margin: 0;
  width: 100%;
  color: ${Label.normal};
  ${typographyCss(Typography.heading2.bold)}
`;

const FilterRow = styled.div`
  display: flex;
  gap: 20px;
  margin-top: 24px;

  ${media.xs} {
    width: 100%;
  }
`;

const FilterSelect = styled(ListboxSelect)`
  ${media.xs} {
    flex: 1;
    min-width: 0;
    width: auto;
  }
`;

const TABLE_MIN_WIDTH = 880;

const Table = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  margin-top: 20px;
`;

const HeaderScroll = styled.div`
  position: sticky;
  top: calc(${NavBarHeight}px + env(safe-area-inset-top, 0px));
  z-index: 2;
  width: 100%;
  padding: 20px 0 44px;
  background: linear-gradient(to bottom, ${BackgroundColor} calc(100% - 32px), rgba(255, 255, 255, 0));

  &::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: 100%;
    height: 20px;
    background-color: ${BackgroundColor};
  }

  ${media.xs} {
    top: calc(${MobileNavBarHeight}px + env(safe-area-inset-top, 0px));
    overflow-x: hidden;
  }
`;

/* 좁은 화면에서는 컬럼을 줄이지 않고 표 전체를 가로로 스크롤한다 */
const BodyScroll = styled.div`
  width: 100%;

  ${media.xs} {
    overflow-x: auto;
    /* 스크롤바가 마지막 행에 겹치지 않도록 아래 여백 확보 */
    padding-bottom: 16px;
  }
`;

const rowLayout = `
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-width: ${TABLE_MIN_WIDTH}px;
`;

const HeaderRow = styled.div`
  ${rowLayout}
`;

const stickyRightCss = `
  ${media.xs} {
    position: sticky;
    right: 0;
    z-index: 1;
    background-color: ${BackgroundColor};
    box-shadow: 4px 0 0 ${BackgroundColor};

    &::before {
      content: '';
      position: absolute;
      top: 0;
      bottom: 0;
      left: -40px;
      width: 40px;
      background: linear-gradient(to right, rgba(255, 255, 255, 0), ${BackgroundColor});
      pointer-events: none;
    }
  }
`;

const HeadCell = styled.span<{ $width: number; $sticky?: boolean }>`
  width: ${(props) => props.$width}px;
  text-align: ${(props) => (props.$width === 90 || props.$width === 92 ? 'left' : 'center')};
  color: ${Label.assistive};
  ${typographyCss(Typography.body1Reading.regular)}

  ${(props) => props.$sticky && stickyRightCss}
`;

const Body = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

const Row = styled.div`
  ${rowLayout}

  & + & {
    margin-top: 26px;
  }

  &:not(:last-child) {
    padding-bottom: 26px;
    border-bottom: 1px solid ${Line.normal};
  }
`;

const Name = styled.span`
  width: 90px;

  color: ${Black.b900};
  ${typographyCss(Typography.title3.bold)}
`;

const Value = styled.span<{ $width: number; $center?: boolean; $highlight?: boolean }>`
  width: ${(props) => props.$width}px;
  text-align: ${(props) => (props.$center ? 'center' : 'left')};
  color: ${(props) => (props.$highlight ? Orange.o500 : Black.b900)};
  ${typographyCss(Typography.heading2.medium)}
`;

const Total = styled.span`
  width: 80px;
  text-align: center;
  color: ${Black.b900};
  ${typographyCss(Typography.title3.bold)}

  ${stickyRightCss}
`;
