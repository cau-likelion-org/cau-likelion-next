import styled from 'styled-components';

import { media } from '@utils/constant/breakpoint';

export const MobileBreak = styled.br`
  display: none;

  ${media.xs} {
    display: inline;
  }
`;

export const DesktopBreak = styled.br`
  ${media.xs} {
    display: none;
  }
`;
