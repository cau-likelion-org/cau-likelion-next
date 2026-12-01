import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import styled from 'styled-components';

import Button from '@common/button/Button';
import useTokenStore from 'src/store/useTokenStore';
import ChungAngLogo from 'src/assets/svg/logo/logo-chungang-symbol.svg';
import IcMenu from 'src/assets/svg/icon/ic-menu.svg';
import IcClose from 'src/assets/svg/icon/ic-close.svg';
import { BackgroundColor, Label } from '@utils/constant/color';
import { media } from '@utils/constant/breakpoint';
import MobileNavModal from './MobileNavModal';

const MobileNavBar = () => {
  const router = useRouter();
  const [isModalOn, setIsModalOn] = useState(false);
  const { access } = useTokenStore((state) => state.token);
  const hasHydrated = useTokenStore((state) => state.hasHydrated);
  const isLogin = hasHydrated && !!access;

  return (
    <>
      <Wrapper>
        <LogoLink href="/" aria-label="홈으로 이동">
          <ChungAngLogo width={168} height={20} />
        </LogoLink>
        <RightSection>
          {!isModalOn && (
            <Button size="small" onClick={() => router.push(isLogin ? '/mypage' : '/login')}>
              {isLogin ? '마이페이지' : '로그인'}
            </Button>
          )}
          <MenuButton
            type="button"
            aria-label={isModalOn ? '메뉴 닫기' : '메뉴 열기'}
            aria-expanded={isModalOn}
            onClick={() => setIsModalOn((prev) => !prev)}
          >
            {isModalOn ? <IcClose width={24} height={24} /> : <IcMenu width={24} height={24} />}
          </MenuButton>
        </RightSection>
      </Wrapper>
      <MobileNavModal isModalOn={isModalOn} onClose={() => setIsModalOn(false)} />
    </>
  );
};

export default MobileNavBar;

const Wrapper = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  height: calc(60px + env(safe-area-inset-top, 0px));
  padding: 0 20px;
  padding-top: env(safe-area-inset-top, 0px);
  background-color: ${BackgroundColor};

  ${media.sm} {
    display: none;
  }
`;

const LogoLink = styled(Link)`
  display: flex;
  min-width: 0;

  svg {
    max-width: 100%;
    height: auto;
  }
`;

const RightSection = styled.div`
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 16px;
`;

const MenuButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  background: none;
  color: ${Label.normal};
  cursor: pointer;
`;
