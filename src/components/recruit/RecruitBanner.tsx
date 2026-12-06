import localFont from 'next/font/local';
import styled from 'styled-components';

import { BackgroundWhite, Orange } from '@utils/constant/color';
import { media } from '@utils/constant/breakpoint';
import { FontFamily, Typography, typographyCss } from '@utils/constant/typography';
import IllustBanner from '@assets/svg/illustration/illust-recruit-banner.svg';
import IllustBannerMobile from '@assets/svg/illustration/illust-recruit-banner-mobile.svg';

const cafe24Ohsquare = localFont({
  src: '../../assets/fonts/Cafe24Ohsquare-v2.0.woff2',
  weight: '700',
  display: 'swap',
});

const STAGE_WIDTH = 1440;
const MOBILE_STAGE_WIDTH = 375;

export interface RecruitBannerProps {
  generation: number;
}

const RecruitBanner = ({ generation }: RecruitBannerProps) => (
  <Wrapper>
    <Illust aria-hidden />
    <IllustMobile aria-hidden />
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

const Illust = styled(IllustBanner)`
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: ${STAGE_WIDTH}px;
  height: 100%;
  overflow: visible;

  ${media.xs} {
    display: none;
  }
`;

const IllustMobile = styled(IllustBannerMobile)`
  display: none;

  ${media.xs} {
    display: block;
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: ${MOBILE_STAGE_WIDTH}px;
    height: 100%;
    overflow: visible;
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
