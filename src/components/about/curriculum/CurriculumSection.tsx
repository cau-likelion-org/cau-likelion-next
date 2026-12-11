import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import styled from 'styled-components';

import Tab from '@common/tab/Tab';
import LoadingArea from '@common/loading/LoadingArea';
import LinearLoading from '@common/loading/LinearLoading';
import EmptyState from '@common/emptyState/EmptyState';
import { getTracks, TRACKS_QUERY_KEY } from 'src/apis/track';
import { getCurriculums } from 'src/apis/curriculum';
import useRecruitInfo from 'src/apis/useRecruitInfo';
import { Label } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

import CurriculumInfoCard from './CurriculumInfoCard';
import WeekAccordion from './WeekAccordion';
import { media } from '@utils/constant/breakpoint';

const CurriculumSection = () => {
  const {
    data: tracks,
    isLoading: isTracksLoading,
    isError: isTracksError,
  } = useQuery({ queryKey: TRACKS_QUERY_KEY, queryFn: () => getTracks() });
  const {
    data: curriculums,
    isLoading: isCurriculumsLoading,
    isError: isCurriculumsError,
  } = useQuery({ queryKey: ['curriculums'], queryFn: () => getCurriculums() });
  const { data: recruit } = useRecruitInfo();

  const isLoading = isTracksLoading || isCurriculumsLoading;
  const isError = isTracksError || isCurriculumsError;

  const [activeTrackKey, setActiveTrackKey] = useState('');

  const activeTrack = tracks?.find((track) => String(track.id) === activeTrackKey) ?? tracks?.[0];

  const weeks = (curriculums ?? [])
    .filter((curriculum) => curriculum.trackId === activeTrack?.id)
    .sort((a, b) => a.id - b.id)
    .map((curriculum) => ({
      key: String(curriculum.id),
      badge: curriculum.week,
      title: curriculum.title,
      content: curriculum.description,
    }));

  return (
    <Wrapper id="curriculum">
      <SectionTitle>{recruit ? `${recruit.generation}기 커리큘럼` : '커리큘럼'}</SectionTitle>
      {isLoading ? (
        <LoadingArea minHeight={300}>
          <LinearLoading />
        </LoadingArea>
      ) : isError ? (
        <EmptyState variant="error" />
      ) : (
        activeTrack && (
          <>
            <TrackTab
              items={(tracks ?? []).map((track) => ({ key: String(track.id), label: track.koName }))}
              activeKey={String(activeTrack.id)}
              onChange={setActiveTrackKey}
              size="large"
              horizontalPadding
            />
            <Content>
              <CurriculumInfoCard track={activeTrack} />
              <WeekAccordion key={activeTrack.id} weeks={weeks} />
            </Content>
          </>
        )
      )}
    </Wrapper>
  );
};

export default CurriculumSection;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 52px;
  width: 100%;
  max-width: 1060px;
  margin: 0 auto;
  padding: 80px 20px;

  ${media.xs} {
    gap: 32px;
    padding: 60px 20px 80px;
  }
`;

const SectionTitle = styled.p`
  margin: 0;
  width: 100%;
  text-align: center;
  color: ${Label.normal};
  ${typographyCss(Typography.display2.bold)}

  ${media.xs} {
    ${typographyCss(Typography.title1.bold)}
  }
`;

const TrackTab = styled(Tab)`
  ${media.xs} {
    overflow-x: auto;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }
`;

const Content = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 20px;
  width: 100%;

  ${media.xs} {
    flex-direction: column;
    align-items: stretch;
  }
`;
