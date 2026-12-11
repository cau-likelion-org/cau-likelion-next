import { useState } from 'react';
import styled from 'styled-components';
import { HiOutlineBell } from 'react-icons/hi';
import Button from '@common/button/Button';
import { Black } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';
import BgLanding from '@assets/svg/illustration/illust-landing-hero.svg';
import BgLandingMobile from '@assets/svg/illustration/illust-landing-hero-mobile.svg';
import LogoLikelion from 'src/assets/svg/logo/logo-likelion.svg';
import LogoX from 'src/assets/svg/logo/logo-x.svg';
import LogoCAU from 'src/assets/svg/logo/logo-cau.svg';
import LogoCatchphrase from 'src/assets/svg/logo/logo-catchphrase.svg';
import useRecruitInfo from 'src/apis/useRecruitInfo';
import RecruitSubscribeModal from '@common/recruitSubscribeModal/RecruitSubscribeModal';
import { containerCss, media } from '@utils/constant/breakpoint';

const DESCRIPTION =
  '중앙대학교 멋쟁이사자처럼은 중앙대학교 학생들로 구성된 IT 창업 동아리입니다.\n세상에 필요한 아이디어를 현실로 만들 첫 발자국을 멋쟁이사자처럼에서 내딛어보세요.';

const MOBILE_DESCRIPTION =
  '중앙대학교 멋쟁이사자처럼은\n중앙대학교 학생들로 구성된 IT 창업 동아리입니다.\n세상에 필요한 아이디어를 현실로 만들\n첫 발자국을 멋쟁이사자처럼에서 내딛어보세요.';

const BUTTON_LABEL = '다음 기수 모집 알림받기';

const MainSection = () => {
  const [isSubscribeModalOpen, setIsSubscribeModalOpen] = useState(false);
  const { data: recruit, isPending } = useRecruitInfo();
  // 모집 중에는 바로 지원할 수 있어 다음 기수 알림 신청을 받지 않는다
  const canNotify = !isPending && !recruit?.isApplyOpen;

  return (
    <Wrapper>
      <DesktopBg width={1440} height={666} aria-label="배경 이미지" />
      <MobileBg aria-label="배경 이미지" />

      <Content>
        <TopGroup>
          <LogoRow>
            <LogoLikelion />
            <LogoX />
            <LogoCAU />
          </LogoRow>
          <MobileLogoRow>
            <LogoLikelion width={93.68} height={10.61} />
            <LogoX width={7.79} height={7.79} />
            <LogoCAU width={39.47} height={22.39} />
          </MobileLogoRow>
          <Catchphrase />
        </TopGroup>

        <DesktopGroup>
          <WideDescription>{DESCRIPTION}</WideDescription>
          <NarrowDescription>{MOBILE_DESCRIPTION}</NarrowDescription>
          {canNotify && (
            <BlurButton
              variant="solid"
              color="assistive"
              size="large"
              trailingIcon={<HiOutlineBell />}
              onClick={() => setIsSubscribeModalOpen(true)}
            >
              {BUTTON_LABEL}
            </BlurButton>
          )}
        </DesktopGroup>

        <MobileGroup>
          <Description>{MOBILE_DESCRIPTION}</Description>
          {canNotify && (
            <BlurButton
              variant="solid"
              color="assistive"
              size="small"
              trailingIcon={<HiOutlineBell />}
              onClick={() => setIsSubscribeModalOpen(true)}
            >
              {BUTTON_LABEL}
            </BlurButton>
          )}
        </MobileGroup>
      </Content>
      <RecruitSubscribeModal isOpen={isSubscribeModalOpen} onClose={() => setIsSubscribeModalOpen(false)} />
    </Wrapper>
  );
};

export default MainSection;

const Wrapper = styled.div`
  position: relative;
  width: 100vw;
  padding-top: clamp(150px, calc((209 / 1440) * 100vw), 209px);
  display: flex;
  align-items: center;
  justify-content: center;
  scroll-snap-align: start;

  ${media.xs} {
    width: 100%;
    height: 652px;
    padding-top: 0;
    align-items: flex-start;
    justify-content: flex-start;
    overflow: hidden;
  }
`;

const DesktopBg = styled(BgLanding)`
  width: 100vw;
  height: calc((666 / 1440) * 100vw);
  margin-bottom: -2px;

  ${media.xs} {
    display: none;
  }
`;

const MobileBg = styled(BgLandingMobile)`
  display: none;

  ${media.xs} {
    display: block;
    position: absolute;
    bottom: -1px;
    left: 50%;
    margin-left: -476px;
    width: 906px;
    height: auto;
  }
`;

const Content = styled.div`
  ${containerCss}
  position: absolute;
  left: 0;
  right: 0;
  top: min(calc((114 / 1440) * 100vw), 114px);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: min(calc((77 / 1440) * 100vw), 77px);

  ${media.xs} {
    position: relative;
    z-index: 1;
    left: auto;
    top: auto;
    width: 100%;
    padding: 76px 20px 0;
    gap: 22px;
  }
`;

const TopGroup = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: min(calc((36 / 1440) * 100vw), 36px);

  ${media.xs} {
    width: 100%;
    gap: 22px;
  }
`;

const LogoRow = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;

  ${media.xs} {
    display: none;
  }
`;

const MobileLogoRow = styled.div`
  display: none;

  ${media.xs} {
    display: flex;
    align-items: center;
    gap: 8.25px;
  }
`;

const Catchphrase = styled(LogoCatchphrase)`
  width: min(calc((694 / 1440) * 100vw), 694px);
  height: auto;

  ${media.xs} {
    width: 100%;
    max-width: 335px;
    height: auto;
  }
`;

const Description = styled.p`
  ${typographyCss(Typography.body1Normal.medium)}
  color: ${Black.b70};
  white-space: pre-line;
  margin: 0;

  ${media.xs} {
    ${typographyCss(Typography.caption2.regular)}
  }
`;

const WideDescription = styled(Description)`
  display: none;

  ${media.md} {
    display: block;
  }
`;

const NarrowDescription = styled(Description)`
  ${media.md} {
    display: none;
  }
`;

const DesktopGroup = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 32px;

  ${media.xs} {
    display: none;
  }
`;

const MobileGroup = styled.div`
  display: none;

  ${media.xs} {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 22px;
    width: 100%;
  }
`;

const BlurButton = styled(Button)`
  backdrop-filter: blur(32px);
  -webkit-backdrop-filter: blur(32px);
`;
