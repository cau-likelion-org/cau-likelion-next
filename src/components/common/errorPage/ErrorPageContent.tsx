import Head from 'next/head';
import { useRouter } from 'next/router';
import styled from 'styled-components';

import Button from '@common/button/Button';
import EmptyState, { EmptyStateVariant } from '@common/emptyState/EmptyState';
import { META_TITLE } from '@utils/constant';

export interface ErrorPageContentProps {
  variant: EmptyStateVariant;
  message: string;
  canRetry?: boolean;
}

const ErrorPageContent = ({ variant, message, canRetry = false }: ErrorPageContentProps) => {
  const router = useRouter();

  return (
    <Wrapper>
      <Head>
        <title>{META_TITLE}</title>
        <meta name="robots" content="noindex" />
      </Head>
      <ErrorState variant={variant} message={message} />
      <ButtonGroup>
        {canRetry && (
          <Button variant="outlined" color="assistive" size="large" onClick={() => router.reload()}>
            다시 시도
          </Button>
        )}
        <Button size="large" onClick={() => router.push('/')}>
          홈으로
        </Button>
      </ButtonGroup>
    </Wrapper>
  );
};

export default ErrorPageContent;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 32px;
  width: 100%;
  min-height: 60vh;
  padding: 80px 20px;
`;

const ErrorState = styled(EmptyState)`
  min-height: auto;
  padding: 0;

  @media (max-width: 600px) {
    padding: 0;
  }
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 12px;
`;
