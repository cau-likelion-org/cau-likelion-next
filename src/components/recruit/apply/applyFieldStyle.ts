import { css } from 'styled-components';

import { Black } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

export const applyFieldHeadingCss = css`
  label {
    color: ${Black.b900};
    ${typographyCss(Typography.heading1.bold)}
  }
`;
