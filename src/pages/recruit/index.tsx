import { ReactElement } from 'react';
import { useRouter } from 'next/router';
import styled from 'styled-components';

import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import Button from '@common/button/Button';
import EmptyState from '@common/emptyState/EmptyState';
import LinearLoading from '@common/loading/LinearLoading';
import LoadingArea from '@common/loading/LoadingArea';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import TalentSection from '@about/talent/TalentSection';
import CurriculumSection from '@about/curriculum/CurriculumSection';
import RoadmapSection from '@about/roadmap/RoadmapSection';
import RecruitHeroSection from '@recruit/hero/RecruitHeroSection';
import RecruitFaqSection from '@recruit/faq/RecruitFaqSection';
import MainPageHead from 'src/components/meta/MainPageHead';
import useRecruitInfo from 'src/apis/useRecruitInfo';
import { media } from '@utils/constant/breakpoint';

const Recruit = () => {
  const router = useRouter();
  const { data: recruit, isLoading, isError } = useRecruitInfo();

  return (
    <>
      <MainPageHead canoUrl="https://cau-likelion.org/recruit" />
      {isLoading ? (
        <LoadingArea minHeight={300}>
          <LinearLoading />
        </LoadingArea>
      ) : isError ? (
        <EmptyState variant="error" />
      ) : (
        recruit && <RecruitHeroSection recruit={recruit} />
      )}
      <TalentSection />
      <CurriculumSection />
      <RoadmapSection />
      {recruit && <RecruitFaqSection faqs={recruit.faqs} />}
      <BottomAction>
        <ApplyButton disabled={!recruit?.isApplyOpen} onClick={() => router.push('/recruit/apply')}>
          지원하기
        </ApplyButton>
      </BottomAction>
      <ToastWrapper>
        <Toast
          variant="negative"
          text="서류 접수 기간이 마감되었습니다."
          show={router.query.applyClosed === 'true'}
          onHidden={() => router.replace('/recruit', undefined, { shallow: true })}
        />
      </ToastWrapper>
    </>
  );
};

Recruit.getLayout = function getLayout(page: ReactElement) {
  return <LayoutFullWidth>{page}</LayoutFullWidth>;
};

export default Recruit;

const BottomAction = styled.div`
  display: flex;
  justify-content: center;
  width: 100%;
  padding: 60px 20px 40px;

  ${media.xs} {
    padding: 22px 20px 171px;
  }
`;

const ApplyButton = styled(Button)`
  width: 277px;
`;
