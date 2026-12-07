import Link from 'next/link';
import { useState } from 'react';
import styled from 'styled-components';

import ContentBadge from '@common/badge/ContentBadge';
import ThumbnailPlaceholder from '@common/thumbnail/ThumbnailPlaceholder';
import { IcTrophy } from '@assets/svg';
import { PROJECT_CATEGORY_LABEL, ProjectCategory } from 'src/apis/project';
import { Black, Label, Line, Orange } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';
import { media } from '@utils/constant/breakpoint';

interface ProjectCardProps {
  title: string;
  generationNumber: number;
  category: ProjectCategory;
  banner: string;
  thumbnail: string;
  href: string;
}

const ProjectCard = ({ title, generationNumber, category, banner, thumbnail, href }: ProjectCardProps) => {
  // 실패한 src를 기억해두면 thumbnail이 바뀔 때 자동으로 다시 시도하게 된다
  const [failedThumbnail, setFailedThumbnail] = useState<string | null>(null);
  const showThumbnail = !!thumbnail && failedThumbnail !== thumbnail;

  return (
    <Link href={href} prefetch={false}>
      <Wrapper>
        <ThumbnailArea>
          {showThumbnail ? (
            // 외부 S3 썸네일은 이미지 최적화 요청 비용 때문에 최적화 없이 받으므로 next/image의 이점이 없다
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={thumbnail}
              src={thumbnail}
              alt={title}
              loading="lazy"
              onError={() => setFailedThumbnail(thumbnail)}
            />
          ) : (
            <ThumbnailPlaceholder />
          )}
          {banner && (
            <AwardBanner>
              <IcTrophy width={24} height={24} />
              <AwardText>{banner}</AwardText>
            </AwardBanner>
          )}
        </ThumbnailArea>
        <Container>
          <Name>{title}</Name>
          <BadgeRow>
            <ContentBadge text={`${generationNumber}기`} color="accent" size="medium" />
            <ContentBadge text={PROJECT_CATEGORY_LABEL[category]} color="accent" size="medium" />
          </BadgeRow>
        </Container>
      </Wrapper>
    </Link>
  );
};

export default ProjectCard;

const Wrapper = styled.div`
  width: 340px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  cursor: pointer;

  ${media.xs} {
    width: 335px;
  }
`;

const ThumbnailArea = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 340 / 191.25;
  border-radius: 12px;
  box-shadow: inset 0 0 0 1px ${Line.subtle};
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const AwardBanner = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background-color: ${Black.b900};
`;

const AwardText = styled.p`
  ${typographyCss(Typography.heading1.bold)}
  flex: 1 0 0;
  min-width: 0;
  color: ${Orange.o500};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin: 0;
`;

const Name = styled.p`
  ${typographyCss(Typography.title3.bold)}
  color: ${Label.normal};
  width: 100%;
  margin: 0;
`;

const BadgeRow = styled.div`
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
`;

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0 6px;
`;
