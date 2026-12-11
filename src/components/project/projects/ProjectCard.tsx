import Link from 'next/link';
import styled from 'styled-components';

import { ProjectListItem } from 'src/apis/project';
import Card from '@common/card/Card';
import ContentBadge from '@common/badge/ContentBadge';
import { Black, Orange, BackgroundColor } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';
import { media } from '@utils/constant/breakpoint';
import { IcTrophy } from '@assets/svg';

interface ProjectCardProps extends ProjectListItem {
  generation: string;
  thumbnailPriority?: boolean;
  onClick?: () => void;
  onThumbnailLoad?: () => void;
}

const ProjectCard = ({
  id,
  thumbnail,
  title,
  category,
  subtitle,
  description,
  banner,
  generation,
  thumbnailPriority = false,
  onClick,
  onThumbnailLoad,
}: ProjectCardProps) => {
  const introText = subtitle || description;

  return (
    <CardLink href={`/project/${id}`} prefetch={false} shallow scroll={false} onClick={onClick}>
      <Card
        thumbnailSrc={thumbnail}
        thumbnailAlt={title}
        thumbnailPriority={thumbnailPriority}
        onThumbnailLoad={onThumbnailLoad}
        thumbnailOverlay={
          (banner || introText) && (
            <>
              {banner && (
                <AwardBanner>
                  <IcTrophy width={24} height={24} />
                  <AwardText>{banner}</AwardText>
                </AwardBanner>
              )}
              {introText && (
                <HoverOverlay>
                  <HoverText>{introText.replace(/\\n/g, ' ')}</HoverText>
                </HoverOverlay>
              )}
            </>
          )
        }
        title={title}
        bottomContent={
          <BadgeRow>
            <ContentBadge text={`${generation}기`} color="accent" size="medium" />
            {category && <ContentBadge text={category} color="accent" size="medium" />}
          </BadgeRow>
        }
      />
    </CardLink>
  );
};

export default ProjectCard;

const CardLink = styled(Link)`
  display: block;
  cursor: pointer;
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
  margin: 0;
  flex: 1 0 0;
  min-width: 0;
  color: ${Orange.o500};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  ${typographyCss(Typography.headline1.bold)}
`;

const HoverOverlay = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-start;
  padding: 12px;
  background-color: ${Orange.o500};
  opacity: 0;
  transition: opacity 0.2s ease;

  ${media.hover} {
    &:hover {
      opacity: 1;
    }
  }
`;

const HoverText = styled.p`
  margin: 0;
  color: ${BackgroundColor};
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
  ${typographyCss(Typography.headline1.bold)}
`;

const BadgeRow = styled.div`
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
`;
