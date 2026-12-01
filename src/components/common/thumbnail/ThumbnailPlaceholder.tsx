import styled from 'styled-components';

import { IcImage } from '@assets/svg';
import { Line } from '@utils/constant/color';

export interface ThumbnailPlaceholderProps {
  className?: string;
  ratio?: number;
  radius?: boolean;
  border?: boolean;
}

const ThumbnailPlaceholder = ({ className, ratio, radius = false, border = false }: ThumbnailPlaceholderProps) => (
  <Wrapper className={className} $ratio={ratio} $radius={radius} $border={border} aria-hidden="true">
    <IcImage />
  </Wrapper>
);

export default ThumbnailPlaceholder;

const Wrapper = styled.div<{ $ratio?: number; $radius: boolean; $border: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  ${(props) => (props.$ratio ? `aspect-ratio: ${props.$ratio};` : 'height: 100%;')}
  border-radius: ${(props) => (props.$radius ? '12px' : '0')};
  border: ${(props) => (props.$border ? `1px solid ${Line.subtle}` : 'none')};
  background-color: ${Line.alternative};
  color: ${Line.neutral};

  svg {
    width: 25.8%;
    height: auto;
  }
`;
