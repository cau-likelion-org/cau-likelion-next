import { ReactElement, useState } from 'react';
import { useRouter } from 'next/router';
import { useQuery } from '@tanstack/react-query';
import styled from 'styled-components';

import Alert from '@common/alert/Alert';
import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import ApplicantLoginForm from '@recruit/ApplicantLoginForm';
import RecruitResultLayout from '@recruit/RecruitResultLayout';
import RecruitResultMessage from '@recruit/result/RecruitResultMessage';
import { getLatestApplicantResult } from 'src/apis/recruitment';
import useRecruitInfo from 'src/apis/useRecruitInfo';
import { media } from '@utils/constant/breakpoint';

const RecruitResultPage = () => {
  const router = useRouter();
  const { data: recruit } = useRecruitInfo();
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const resultQuery = useQuery({
    queryKey: ['recruitResult', accessToken],
    queryFn: () => getLatestApplicantResult(accessToken ?? ''),
    enabled: !!accessToken,
    retry: 1,
    networkMode: 'always',
  });

  const result = resultQuery.data;
  const isFinalTargetMissing =
    recruit?.phase === 'FINAL_ANNOUNCED' && result?.stage === 'DOCUMENT' && result.status === 'FAIL';

  // 결과를 받기 전까지 로그인 화면을 유지해, 조회에 실패해도 입력값 그대로 다시 로그인하면 재조회한다
  if (!result || !recruit || isFinalTargetMissing) {
    return (
      <Wrapper>
        <ApplicantLoginForm
          title="결과 확인"
          isApplyOpen={!!recruit?.isApplyOpen}
          onSubmittedHistory={(history) => setAccessToken(history.accessToken)}
          loading={resultQuery.isFetching}
        />
        <ToastWrapper>
          <Toast
            variant="negative"
            text={'결과를 불러오지 못했습니다.\n다시 시도해 주세요.'}
            show={resultQuery.isError && !resultQuery.isFetching}
          />
        </ToastWrapper>
        {isFinalTargetMissing && (
          <Alert
            heading="최종 결과 확인 대상자가 아닙니다."
            body="최종 결과는 서류전형 합격자에 한해 확인하실 수 있습니다."
            onDimmerClick={() => setAccessToken(null)}
            actions={[{ label: '닫기', variant: 'primary', onClick: () => setAccessToken(null) }]}
          />
        )}
      </Wrapper>
    );
  }

  const isDocumentPassed = result.stage === 'DOCUMENT' && result.status === 'PASS';

  return (
    <ResultWrapper>
      <RecruitResultLayout
        title={result.stage === 'DOCUMENT' ? '서류 전형 결과' : '최종 결과'}
        subtitle={recruit.title}
        actionLabel={isDocumentPassed ? '지원하기 페이지로' : '메인 페이지로'}
        actionGap={54}
        onAction={() => router.push(isDocumentPassed ? '/recruit' : '/')}
      >
        <RecruitResultMessage result={result} />
      </RecruitResultLayout>
    </ResultWrapper>
  );
};

RecruitResultPage.getLayout = function getLayout(page: ReactElement) {
  return <LayoutFullWidth>{page}</LayoutFullWidth>;
};

export default RecruitResultPage;

const Wrapper = styled.div`
  display: flex;
  justify-content: center;
  width: 100%;
  padding: 0 20px 68px;

  ${media.xs} {
    padding-bottom: 0;
  }
`;

const ResultWrapper = styled(Wrapper)`
  padding-bottom: 20px;

  ${media.xs} {
    padding-bottom: 0;
  }
`;
