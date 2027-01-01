import { useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import styled from 'styled-components';

import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import { IcKakaotalk, IcInstagram, IcEmail } from '@assets/svg';
import { BackgroundLight, Label, Line } from '@utils/constant/color';
import { ContainerPaddingXl, media } from '@utils/constant/breakpoint';
import { Typography, typographyCss } from '@utils/constant/typography';
import LikelionCAULogo from 'src/assets/svg/logo/logo-likelion-chungang.svg';
import useToast from 'src/hooks/useToast';

// 모든 페이지 footer에 항상 마운트되므로, 이메일 복사 버튼을 눌렀을 때만 받는다
const EmailCopyModal = dynamic(() => import('./EmailCopyModal'), { ssr: false });

const EMAIL = 'puang@likelion.org';

const INITIAL_YEAR = 2027;

const SOCIAL_LINKS = [
  { icon: IcKakaotalk, href: 'https://pf.kakao.com/_HMPxfG', label: '카카오톡 채널' },
  { icon: IcInstagram, href: 'https://www.instagram.com/likelion_cau', label: '인스타그램' },
];

const Footer = ({ isLandingLayout }: { isLandingLayout: boolean }) => {
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const { showToast, toastProps } = useToast();
  // 정적 페이지 HTML에는 빌드한 해가 남으므로, 첫 렌더는 고정값으로 맞추고 이후 현재 연도로 바꿔 hydration 불일치를 막는다
  const year = useSyncExternalStore(
    () => () => {},
    () => new Date().getFullYear(),
    () => INITIAL_YEAR,
  );

  // 클립보드 권한이 없거나 막힌 환경에서는 복사 완료 모달 대신 실패를 알린다
  const handleClickEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setIsEmailModalOpen(true);
    } catch {
      showToast('negative', '이메일 복사에 실패했습니다.\n다시 시도해 주세요.');
    }
  };

  return (
    <Wrapper isLandingLayout={isLandingLayout}>
      <Container>
        <Main>
          <LikelionCAULogo width={220} height={20} aria-label="로고 이미지" />
          <List>
            <span>중앙대학교</span>
            <VerticalDivider />
            <span>멋쟁이사자처럼</span>
          </List>
          <HorizontalDivider />
          <Content>
            <Copyright>
              © {year} CAU LIKELION<DesktopOnly>. All rights reserved</DesktopOnly>
            </Copyright>
            <Action>
              {SOCIAL_LINKS.map(({ icon: Icon, href, label }, index) => (
                <IconButton key={index} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                  <Icon width={20} height={20} />
                </IconButton>
              ))}
              <IconButton as="button" type="button" aria-label="이메일 주소 복사" onClick={handleClickEmail}>
                <IcEmail width={20} height={20} />
              </IconButton>
            </Action>
          </Content>
        </Main>
      </Container>
      {isEmailModalOpen && (
        <EmailCopyModal
          email={EMAIL}
          onClose={() => setIsEmailModalOpen(false)}
          onCopyFailed={() => showToast('negative', '이메일 복사에 실패했습니다.\n다시 시도해 주세요.')}
        />
      )}
      <ToastWrapper>
        <Toast {...toastProps} />
      </ToastWrapper>
    </Wrapper>
  );
};

export default Footer;

const Wrapper = styled.div<{ isLandingLayout: boolean }>`
  width: 100vw;
  position: relative;
  left: 50%;
  right: 50%;
  margin-left: -50vw;
  margin-right: -50vw;
  display: flex;
  flex-direction: column;
  align-items: center;
  background-color: ${BackgroundLight.secondary};
  box-shadow: inset 0 1px 0 0 ${Line.subtle};
  scroll-snap-align: ${(props) => props.isLandingLayout && 'end'};
`;

const Container = styled.div`
  width: 100%;
  max-width: 1440px;
  padding: 40px 20px calc(24px + env(safe-area-inset-bottom, 0px));
  display: flex;
  flex-direction: column;
  align-items: center;

  ${media.md} {
    padding-bottom: 24px;
  }

  ${media.xl} {
    max-width: none;
    padding-left: ${ContainerPaddingXl}px;
    padding-right: ${ContainerPaddingXl}px;
  }
`;

const Main = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;

  ${media.md} {
    max-width: 1100px;
    padding: 0 20px;
  }
  ${media.xl} {
    max-width: none;
    padding: 0;
  }
`;

const List = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 8px;
  ${typographyCss({ ...Typography.label2.bold, fontWeight: 500 })}
  color: ${Label.alternative};
`;

const VerticalDivider = styled.div`
  width: 1px;
  height: 18px;
  background-color: ${Line.normal};
`;

const HorizontalDivider = styled.div`
  width: 100%;
  height: 1px;
  background-color: ${Line.subtle};
`;

const Content = styled.div`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Copyright = styled.p`
  ${typographyCss({ ...Typography.label2.bold, fontWeight: 500 })}
  color: ${Label.alternative};
  margin: 0;
`;

const DesktopOnly = styled.span`
  display: none;

  ${media.md} {
    display: inline;
  }
`;

const Action = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
`;

const IconButton = styled.a`
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: none;
  padding: 0;
  cursor: pointer;
`;
