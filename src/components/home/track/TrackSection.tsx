import { useQuery } from '@tanstack/react-query';
import styled from 'styled-components';

import Chip from '@common/chip/Chip';
import LoadingArea from '@common/loading/LoadingArea';
import { getTracks, TRACKS_QUERY_KEY } from 'src/apis/track';
import useRecruitInfo from 'src/apis/useRecruitInfo';
import LinearLoading from '@common/loading/LinearLoading';
import EmptyState from '@common/emptyState/EmptyState';
import { Black, BackgroundWhite, Line } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';
import { media, textContainerCss } from '@utils/constant/breakpoint';

const TrackSection = () => {
  const { data: tracks, isLoading, isError } = useQuery({ queryKey: TRACKS_QUERY_KEY, queryFn: () => getTracks() });
  const { data: recruit } = useRecruitInfo();

  return (
    <Wrapper>
      <Title>{recruit ? `${recruit.generation}기 트랙 소개` : '트랙 소개'}</Title>
      {isLoading ? (
        <LoadingArea minHeight={300}>
          <LinearLoading />
        </LoadingArea>
      ) : isError ? (
        <EmptyState variant="error" />
      ) : (
        <TrackListGroup>
          <TrackList>
            {tracks?.map(({ id, koName, enName, introduction, techStack }) => (
              <TrackCard key={id}>
                <TrackHeader>
                  <TrackName>{koName}</TrackName>
                  <TrackEnglishName>{enName}</TrackEnglishName>
                </TrackHeader>
                <TrackBody>
                  <BulletBox>
                    {introduction
                      .split('\n')
                      .filter((line) => line.trim() !== '')
                      .map((line, index) => (
                        <li key={index}>{line}</li>
                      ))}
                  </BulletBox>
                  <ChipWrap>
                    {techStack.map((chip) => (
                      <Chip key={chip} variant="outlined" size="medium">
                        {chip}
                      </Chip>
                    ))}
                  </ChipWrap>
                </TrackBody>
              </TrackCard>
            ))}
          </TrackList>
          <Footnote>*출처정보 (2026년 02월 기준)</Footnote>
        </TrackListGroup>
      )}
    </Wrapper>
  );
};

export default TrackSection;

const Wrapper = styled.div`
  ${textContainerCss}
  padding-top: 80px;
  padding-bottom: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 52px;
  scroll-snap-align: start;

  ${media.xs} {
    padding-top: 60px;
    padding-bottom: 60px;
  }
`;

const Title = styled.h2`
  ${typographyCss(Typography.display2.bold)}
  color: ${Black.b900};
  margin: 0;

  ${media.xs} {
    ${typographyCss(Typography.title1.bold)}
  }
`;

const TrackListGroup = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 28px;
`;

const TrackList = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
`;

const TrackCard = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  padding: 32px;
  border-radius: 22px;
  background-color: ${BackgroundWhite.secondary};
  box-shadow: inset 0 0 0 1px ${Line.subtle};

  ${media.xs} {
    gap: 22px;
  }
`;

const TrackHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;

  ${media.xs} {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
  }
`;

const TrackName = styled.p`
  ${typographyCss(Typography.title2.bold)}
  color: ${Black.b900};
  margin: 0;
`;

const TrackEnglishName = styled.p`
  ${typographyCss(Typography.headline1.regular)}
  color: ${Black.b80};
  margin: 0;
`;

const TrackBody = styled.div`
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 20px;

  ${media.xs} {
    flex-direction: column;
  }
`;

const BulletBox = styled.ul`
  flex: 1 0 0;
  min-width: 0;
  margin: 0;
  padding: 32px;
  border-radius: 8px;
  background-color: ${BackgroundWhite.tertiary};
  ${typographyCss(Typography.body1Normal.medium)}
  color: ${Black.b900};

  li {
    margin-left: 24px;
    margin-bottom: 8px;
  }
  li:last-child {
    margin-bottom: 0;
  }

  ${media.xs} {
    flex: 0 0 auto;
    width: 100%;
    padding: 22px;
  }
`;

const ChipWrap = styled.div`
  width: 280px;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 14px;

  ${media.xs} {
    width: 100%;
  }
`;

const Footnote = styled.p`
  ${typographyCss(Typography.caption1.regular)}
  color: ${Black.b50};
  align-self: flex-start;
  margin: 0;
`;
