import styled from 'styled-components';

import FaqCardList, { FaqItem } from '@mypage/FaqCardList';
import { Label } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

const FaqSection = ({
  items,
  onChange,
  showErrors,
  disabled = false,
}: {
  items: FaqItem[];
  onChange: (items: FaqItem[]) => void;
  showErrors: boolean;
  disabled?: boolean;
}) => {
  return (
    <Section>
      <Title>FAQ</Title>
      <FaqCardList items={items} onChange={onChange} showErrors={showErrors} disabled={disabled} />
    </Section>
  );
};

export default FaqSection;

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
`;

const Title = styled.h3`
  margin: 0;
  color: ${Label.normal};
  ${typographyCss(Typography.heading2.bold)}
`;
