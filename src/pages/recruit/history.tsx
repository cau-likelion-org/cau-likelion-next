import { ReactElement, useState } from 'react';
import { useRouter } from 'next/router';
import styled from 'styled-components';

import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import ApplicantLoginForm, { SubmittedHistory } from '@recruit/ApplicantLoginForm';
import RecruitSummary from '@recruit/RecruitSummary';
import useRecruitInfo from 'src/apis/useRecruitInfo';
import { toDateTimeLabel } from '@utils/date';
import { media } from '@utils/constant/breakpoint';

const RecruitHistory = () => {
  const router = useRouter();
  const { data: recruit } = useRecruitInfo();
  const [history, setHistory] = useState<SubmittedHistory | null>(null);
  const isPasswordChanged = router.query.passwordChanged === 'true';

  if (!history) {
    return (
      <Wrapper>
        <ApplicantLoginForm
          title="지원 내역 확인"
          isApplyOpen={!!recruit?.isApplyOpen}
          onSubmittedHistory={setHistory}
        />
        <ToastWrapper>
          <Toast
            variant="positive"
            text="비밀번호가 변경되었습니다."
            show={isPasswordChanged}
            onHidden={() => router.replace('/recruit/history', undefined, { shallow: true })}
          />
        </ToastWrapper>
      </Wrapper>
    );
  }

  return (
    <HistoryWrapper>
      <RecruitSummary
        title="지원 내역"
        subtitle={recruit?.title ?? ''}
        rows={[
          { label: '제출 상태', value: '제출완료' },
          { label: '제출 일시', value: toDateTimeLabel(history.submittedAt) },
          { label: '지원 파트', value: history.part },
        ]}
        notices={['서류 결과는 결과 공개 후 지원하기 페이지의 [결과 확인]에서 확인할 수 있습니다.']}
        actionLabel="지원하기 페이지로"
        actionGap={74}
        onAction={() => router.push('/recruit')}
      />
    </HistoryWrapper>
  );
};

RecruitHistory.getLayout = function getLayout(page: ReactElement) {
  return <LayoutFullWidth>{page}</LayoutFullWidth>;
};

export default RecruitHistory;

const Wrapper = styled.div`
  display: flex;
  justify-content: center;
  width: 100%;
  padding: 0 20px 68px;

  ${media.xs} {
    padding-bottom: 0;
  }
`;

const HistoryWrapper = styled(Wrapper)`
  padding-bottom: 20px;

  ${media.xs} {
    padding-bottom: 0;
  }
`;
