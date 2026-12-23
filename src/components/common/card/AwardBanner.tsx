import styled from 'styled-components';

import { IcTrophy } from '@assets/svg';
import { Black, Orange } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

interface AwardBannerProps {
  text: string;
  size?: 'medium' | 'large';
}

const AwardBanner = ({ text, size = 'medium' }: AwardBannerProps) => (
  <Wrapper $size={size}>
    <IcTrophy width={24} height={24} />
    <Text $size={size}>{text}</Text>
  </Wrapper>
);

export default AwardBanner;

const Wrapper = styled.div<{ $size: 'medium' | 'large' }>`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: ${({ $size }) => ($size === 'large' ? 10 : 12)}px;
  padding: 12px;
  background-color: ${Black.b900};
`;

const Text = styled.p<{ $size: 'medium' | 'large' }>`
  margin: 0;
  flex: 1 0 0;
  min-width: 0;
  color: ${Orange.o500};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  ${({ $size }) => typographyCss($size === 'large' ? Typography.heading1.bold : Typography.headline1.bold)}
`;
