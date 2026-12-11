import { useRef, useState } from 'react';
import styled from 'styled-components';

import Modal, { ModalActionArea, ModalInformation, ModalTitle } from '@common/modal/Modal';
import TextButton from '@common/textButton/TextButton';
import Tooltip from '@common/tooltip/Tooltip';
import useOutsideClick from 'src/hooks/useOutsideClick';
import { Label } from '@utils/constant/color';
import { media, XS_MEDIA_QUERY } from '@utils/constant/breakpoint';
import { Typography, typographyCss } from '@utils/constant/typography';
import portalCaptureExample from '@assets/image/portal-capture-example.webp';

const GUIDE = '정보가 잘 보이게 캡쳐해주세요.';
const EXAMPLE_IMAGE_PROPS = {
  src: portalCaptureExample.src,
  width: portalCaptureExample.width,
  height: portalCaptureExample.height,
  alt: '포탈 내정보수정 화면 캡처 예시',
};

type ExampleView = 'popover' | 'modal';

const PortalExampleLink = () => {
  const [openView, setOpenView] = useState<ExampleView | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const close = () => setOpenView(null);
  useOutsideClick(wrapperRef, close, openView === 'popover');

  const toggle = () => {
    if (openView) return close();
    setOpenView(window.matchMedia(XS_MEDIA_QUERY).matches ? 'modal' : 'popover');
  };

  return (
    <div ref={wrapperRef}>
      <LinkButton type="button" aria-expanded={!!openView} onClick={toggle}>
        예시 이미지 보기
      </LinkButton>
      {openView === 'popover' && (
        <Popover text={GUIDE} position="right">
          <ExampleImage {...EXAMPLE_IMAGE_PROPS} />
        </Popover>
      )}
      {openView === 'modal' && (
        <Modal size="medium" ariaLabel={GUIDE} onClose={close}>
          <ModalInformation>
            <ModalBody>
              <ModalTitle>{GUIDE}</ModalTitle>
              <ModalExampleImage {...EXAMPLE_IMAGE_PROPS} />
            </ModalBody>
          </ModalInformation>
          <ModalActionArea>
            <TextButton onClick={close}>닫기</TextButton>
          </ModalActionArea>
        </Modal>
      )}
    </div>
  );
};

export default PortalExampleLink;

const LinkButton = styled.button`
  flex-shrink: 0;
  padding: 0;
  border: none;
  background: none;
  color: ${Label.alternative};
  text-decoration: underline;
  cursor: pointer;
  ${typographyCss(Typography.body2Normal.regular)}

  ${media.xs} {
    ${typographyCss(Typography.caption1.medium)}
  }
`;

const Popover = styled(Tooltip)`
  position: absolute;
  top: -2px;
  left: calc(100% + 20px);
  z-index: 10;
`;

const ExampleImage = styled.img`
  display: block;
  width: 200px;
  height: auto;
`;

const ModalBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
`;

const ModalExampleImage = styled.img`
  display: block;
  width: 100%;
  height: auto;
`;
