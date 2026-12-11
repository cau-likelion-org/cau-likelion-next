import { ReactNode } from 'react';
import styled from 'styled-components';

import CircularLoading from '@common/loading/CircularLoading';

const LoadingArea = ({ minHeight, children }: { minHeight: number; children?: ReactNode }) => (
  <Wrapper $minHeight={minHeight}>{children ?? <CircularLoading size={32} />}</Wrapper>
);

export default LoadingArea;

const Wrapper = styled.div<{ $minHeight: number }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: ${(props) => props.$minHeight}px;
`;
