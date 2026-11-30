import styled from 'styled-components';
import { useQuery } from '@tanstack/react-query';
import { getFaqs } from 'src/apis/faq';
import LinearLoading from '@common/loading/LinearLoading';
import LoadingArea from '@common/loading/LoadingArea';
import EmptyState from '@common/emptyState/EmptyState';
import FAQAccordion from '@common/faqAccordion/FAQAccordion';
import { Black } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';
import { media, textContainerCss } from '@utils/constant/breakpoint';

const FAQSection = () => {
  const { data: faqs, isLoading, isError } = useQuery({ queryKey: ['faqs'], queryFn: () => getFaqs() });

  return (
    <Wrapper>
      <Title>FAQ</Title>
      {isLoading ? (
        <LoadingArea minHeight={300}>
          <LinearLoading />
        </LoadingArea>
      ) : isError ? (
        <EmptyState variant="error" />
      ) : (
        <FAQAccordion items={faqs ?? []} />
      )}
    </Wrapper>
  );
};

export default FAQSection;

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

const Title = styled.p`
  ${typographyCss(Typography.display2.bold)}
  color: ${Black.b900};
  margin: 0;

  ${media.xs} {
    ${typographyCss(Typography.title1.bold)}
  }
`;
