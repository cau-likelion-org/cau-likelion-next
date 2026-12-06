import localFont from 'next/font/local';
import styled from 'styled-components';

import { BackgroundWhite, Orange } from '@utils/constant/color';
import { media } from '@utils/constant/breakpoint';
import { FontFamily, Typography, typographyCss } from '@utils/constant/typography';
import bannerIllustUrl from '@assets/svg/illustration/illust-recruit-banner.svg?url';
import bannerIllustMobileUrl from '@assets/svg/illustration/illust-recruit-banner-mobile.svg?url';

const cafe24Ohsquare = localFont({
  src: '../../../assets/fonts/Cafe24Ohsquare-v2.0.woff2',
  weight: '700',
  display: 'swap',
});

// 그래픽이 1440·375 무대 밖까지 뻗어 있어 넓힌 SVG를 쓰고, 무대 가운데에 맞도록 중심을 옮긴다
const ILLUST = { width: 1680.128, centerOffset: -98.034 };
const MOBILE_ILLUST = { width: 768.406, centerOffset: -79.04 };

export interface RecruitBannerProps {
  generation: number;
}

const RecruitBanner = ({ generation }: RecruitBannerProps) => (
  <Wrapper>
    <Illust aria-hidden />
    <TextGroup>
      <Title>
        중앙대 멋쟁이사자처럼의
        <br />
        {generation}번째 아기사자를
        <MobileBreak /> 찾습니다
      </Title>
      <Subtitle>
        멋쟁이사자처럼 중앙대학교
        <MobileBreak /> {generation}기 아기사자 모집
      </Subtitle>
    </TextGroup>
  </Wrapper>
);

export default RecruitBanner;

const Wrapper = styled.div`
  position: relative;
  width: 100%;
  height: 300px;
  overflow: hidden;
  background-color: ${Orange.o500};
`;

const Illust = styled.div`
  position: absolute;
  top: 0;
  left: calc(50% + ${ILLUST.centerOffset}px);
  transform: translateX(-50%);
  width: ${ILLUST.width}px;
  height: 100%;
  background: url(${bannerIllustUrl}) center / 100% 100% no-repeat;

  ${media.xs} {
    left: calc(50% + ${MOBILE_ILLUST.centerOffset}px);
    width: ${MOBILE_ILLUST.width}px;
    background-image: url(${bannerIllustMobileUrl});
  }
`;

const TextGroup = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 574px;
  color: ${BackgroundWhite.primary};
  text-align: center;
  word-break: keep-all;

  ${media.xs} {
    top: 45.684px;
    transform: translateX(-50%);
    width: 315px;
  }
`;

const Title = styled.h2`
  margin: 0;
  font-family: ${cafe24Ohsquare.style.fontFamily}, ${FontFamily};
  font-weight: 700;
  font-size: 52px;
  line-height: 1.3;
  letter-spacing: -1.4664px;

  ${media.xs} {
    font-size: 32px;
    letter-spacing: -0.9024px;
  }
`;

const Subtitle = styled.p`
  margin: 0;
  ${typographyCss(Typography.heading2.medium)}

  ${media.xs} {
    ${typographyCss(Typography.body1Normal.medium)}
  }
`;

const MobileBreak = styled.br`
  display: none;

  ${media.xs} {
    display: inline;
  }
`;
