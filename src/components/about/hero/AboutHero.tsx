import styled from 'styled-components';

import PageHeader from '@common/pageHeader/PageHeader';
import { Black, Orange } from '@utils/constant/color';
import { media } from '@utils/constant/breakpoint';
import { Typography, typographyCss } from '@utils/constant/typography';
import illustBackUrl from '@assets/svg/illustration/illust-about-hero-back.svg?url';
import illustBackMobileUrl from '@assets/svg/illustration/illust-about-hero-back-mobile.svg?url';
import illustFrontUrl from '@assets/svg/illustration/illust-about-hero-front.svg?url';

const STAGE_WIDTH = 1440;
const GROUND_HEIGHT = 22.05;

const AboutHero = () => {
  return (
    <Wrapper>
      <Stage aria-hidden>
        <Back />
      </Stage>
      <BackMobile aria-hidden />
      <Header
        align="center"
        title={
          <>
            중앙대학교
            <MobileBreak /> 멋쟁이사자처럼
          </>
        }
        subtitle={
          <>
            아이디어를 현실로 만드는 IT 창업 동아리,
            <MobileBreak /> 중앙대학교 멋쟁이사자처럼입니다.
            <br />
            기획, 디자인, 개발 파트가 함께 소통하며
            <MobileBreak /> 우리만의 서비스를 세상에 내놓는 경험을 쌓아갑니다.
          </>
        }
      />
      <Ground aria-hidden />
      <Stage aria-hidden>
        <Front />
      </Stage>
    </Wrapper>
  );
};

export default AboutHero;

const Wrapper = styled.div`
  position: relative;
  width: 100%;
  overflow: hidden;
  background-color: ${Orange.o100};
`;

const Stage = styled.div`
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: ${STAGE_WIDTH}px;
  height: 100%;

  ${media.xs} {
    display: none;
  }
`;

const Header = styled(PageHeader)`
  position: relative;
  z-index: 1;
  gap: 32px;
  padding-bottom: 80px;
  padding-left: 20px;
  padding-right: 20px;

  p {
    color: ${Black.b900};
  }

  ${media.xs} {
    gap: 18px;
    padding-top: 43px;
    padding-bottom: 43px;

    p:last-of-type {
      ${typographyCss(Typography.label1Normal.medium)}
    }
  }
`;

const MobileBreak = styled.br`
  display: none;

  ${media.xs} {
    display: inline;
  }
`;

const Back = styled.div`
  position: absolute;
  top: 17.99px;
  left: 50%;
  transform: translateX(-50%);
  width: 603.92px;
  height: 321.789px;
  background: url(${illustBackUrl}) center / 100% 100% no-repeat;
`;

const BackMobile = styled.div`
  display: none;

  ${media.xs} {
    display: block;
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    bottom: -11.77px;
    width: 106.13%;
    aspect-ratio: 397.993 / 212.064;
    background: url(${illustBackMobileUrl}) center / 100% 100% no-repeat;
  }
`;

const Ground = styled.div`
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: ${GROUND_HEIGHT}px;
  background-color: ${Orange.o200};
`;

// 왼쪽 사자와 오른쪽 동물 둘은 모두 바닥 띠 위에 붙어 있어 한 장으로 합쳤다
const Front = styled.div`
  position: absolute;
  bottom: ${GROUND_HEIGHT}px;
  left: 78.19px;
  width: 1187.739px;
  height: 103.654px;
  background: url(${illustFrontUrl}) center / 100% 100% no-repeat;
`;
