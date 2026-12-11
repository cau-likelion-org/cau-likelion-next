import { useState, type ReactNode } from 'react';
import styled from 'styled-components';

import { Label, Line } from '@utils/constant/color';
import Thumbnail from '@common/thumbnail/Thumbnail';
import ThumbnailPlaceholder from '@common/thumbnail/ThumbnailPlaceholder';
import SkeletonText from '@common/loading/SkeletonText';
import { skeletonPulse } from '@common/loading/skeletonPulse';

export interface CardProps {
  className?: string;
  platform?: 'desktop' | 'mobile';
  thumbnailSrc?: string;
  thumbnailAlt?: string;
  thumbnailRatio?: number;
  thumbnailOverlay?: ReactNode;
  title?: string;
  caption?: string;
  subCaption?: string;
  extraCaption?: string;
  topContent?: ReactNode;
  bottomContent?: ReactNode;
  skeleton?: boolean;
  thumbnailPriority?: boolean;
  onClick?: () => void;
  onThumbnailLoad?: () => void;
}

const CARD_GRID_SIZES =
  '(max-width: 600px) 100vw, (max-width: 767px) 50vw, (max-width: 991px) 33vw, (max-width: 1599px) 25vw, 20vw';

const PLATFORM_STYLE = {
  desktop: {
    gap: 10,
    infoAreaGap: 10,
    contentGap: 8,
    infoAreaPaddingX: 6,
    titleFontSize: 24,
    titleLineHeight: 1.334,
    titleLetterSpacing: '-0.552px',
    titleFontWeight: 700,
    captionFontSize: 16,
    captionLineHeight: 1.625,
    captionLetterSpacing: '0.0912px',
    captionFontWeight: 400,
  },
  mobile: {
    gap: 8,
    infoAreaGap: 6,
    contentGap: 4,
    infoAreaPaddingX: 0,
    titleFontSize: 15,
    titleLineHeight: 1.467,
    titleLetterSpacing: '0.144px',
    titleFontWeight: 600,
    captionFontSize: 13,
    captionLineHeight: 1.385,
    captionLetterSpacing: '0.2522px',
    captionFontWeight: 500,
  },
} as const;

const Card = ({
  className,
  platform = 'desktop',
  thumbnailSrc,
  thumbnailAlt = '',
  thumbnailRatio = 16 / 9,
  thumbnailOverlay,
  title,
  caption,
  subCaption,
  extraCaption,
  topContent,
  bottomContent,
  skeleton = false,
  thumbnailPriority = false,
  onClick,
  onThumbnailLoad,
}: CardProps) => {
  const style = PLATFORM_STYLE[platform];

  // 실패한 src를 기억해두면 thumbnailSrc가 바뀔 때 자동으로 다시 시도하게 된다
  const [failedThumbnail, setFailedThumbnail] = useState<string | null>(null);
  const showThumbnail = !!thumbnailSrc && failedThumbnail !== thumbnailSrc;

  return (
    <Wrapper className={className}>
      <CardBody as={onClick ? 'button' : 'div'} type={onClick ? 'button' : undefined} gap={style.gap} onClick={onClick}>
        <ThumbnailArea>
          {skeleton ? (
            <SkeletonThumbnail ratio={thumbnailRatio} />
          ) : showThumbnail ? (
            <Thumbnail
              src={thumbnailSrc}
              alt={thumbnailAlt}
              ratio={thumbnailRatio}
              sizes={CARD_GRID_SIZES}
              priority={thumbnailPriority}
              onError={() => setFailedThumbnail(thumbnailSrc)}
              onLoad={onThumbnailLoad}
            />
          ) : (
            <ThumbnailPlaceholder ratio={thumbnailRatio} />
          )}
          {!skeleton && thumbnailOverlay && <Overlay>{thumbnailOverlay}</Overlay>}
        </ThumbnailArea>
        <InfoArea gap={style.infoAreaGap} paddingX={style.infoAreaPaddingX}>
          {topContent && <SlotContent>{topContent}</SlotContent>}
          <Content gap={style.contentGap}>
            {skeleton ? <SkeletonText length="100%" /> : title && <Title $style={style}>{title}</Title>}
            {skeleton
              ? caption !== undefined && <SkeletonText length="75%" />
              : caption && <Caption $style={style}>{caption}</Caption>}
            {skeleton
              ? subCaption !== undefined && <SkeletonText length="50%" />
              : subCaption && <Caption $style={style}>{subCaption}</Caption>}
            {skeleton
              ? extraCaption !== undefined && <SkeletonText length="25%" />
              : extraCaption && <Caption $style={style}>{extraCaption}</Caption>}
          </Content>
          {bottomContent && <SlotContent>{bottomContent}</SlotContent>}
        </InfoArea>
      </CardBody>
    </Wrapper>
  );
};

export default Card;

const Wrapper = styled.div`
  position: relative;
  width: 100%;
  min-width: 0;
`;

const CardBody = styled.div<{ gap: number }>`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${(props) => props.gap}px;
  width: 100%;
  border: none;
  background: none;
  padding: 0;
  text-align: left;
  cursor: ${(props) => (props.onClick ? 'pointer' : 'inherit')};
`;

const ThumbnailArea = styled.div`
  position: relative;
  width: 100%;
  overflow: hidden;
  border-radius: 12px;
  border: 1px solid ${Line.subtle};
`;

const SkeletonThumbnail = styled.div<{ ratio: number }>`
  width: 100%;
  aspect-ratio: ${(props) => props.ratio};
  background-color: rgba(112, 115, 124, 0.05);
  animation: ${skeletonPulse} 1.5s ease-in-out infinite;
`;

const Overlay = styled.div`
  position: absolute;
  inset: 0;
`;

const InfoArea = styled.div<{ gap: number; paddingX: number }>`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${(props) => props.gap}px;
  width: 100%;
  padding: 0 ${(props) => props.paddingX}px;
`;

const SlotContent = styled.div`
  width: 100%;
`;

const Content = styled.div<{ gap: number }>`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${(props) => props.gap}px;
  width: 100%;
`;

const Title = styled.p<{ $style: (typeof PLATFORM_STYLE)[keyof typeof PLATFORM_STYLE] }>`
  margin: 0;
  width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: ${Label.normal};
  font-size: ${(props) => props.$style.titleFontSize}px;
  line-height: ${(props) => props.$style.titleLineHeight};
  letter-spacing: ${(props) => props.$style.titleLetterSpacing};
  font-weight: ${(props) => props.$style.titleFontWeight};
`;

const Caption = styled.p<{ $style: (typeof PLATFORM_STYLE)[keyof typeof PLATFORM_STYLE] }>`
  margin: 0;
  width: 100%;
  color: ${Label.alternative};
  font-size: ${(props) => props.$style.captionFontSize}px;
  line-height: ${(props) => props.$style.captionLineHeight};
  letter-spacing: ${(props) => props.$style.captionLetterSpacing};
  font-weight: ${(props) => props.$style.captionFontWeight};
`;
