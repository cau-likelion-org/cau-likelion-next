import { RefObject, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import styled from 'styled-components';

import { MODAL_Z_INDEX } from '@common/modalOverlay/ModalOverlay';
import { BackgroundColor, Fill, Label } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

const LIST_GAP = 4;

export interface ListboxOptionsProps {
  anchorRef: RefObject<HTMLElement>;
  listRef: RefObject<HTMLDivElement>;
  listId: string;
  options: string[];
  value: string;
  activeIndex: number;
  onSelect: (option: string, index: number) => void;
  onClose: () => void;
}

// 모달의 스크롤 영역 안에서 잘리지 않도록 body에 띄우고, 아래 공간이 모자라면 위로 펼친다
const ListboxOptions = ({
  anchorRef,
  listRef,
  listId,
  options,
  value,
  activeIndex,
  onSelect,
  onClose,
}: ListboxOptionsProps) => {
  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const list = listRef.current;
    if (!anchor || !list) return;

    const rect = anchor.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - LIST_GAP;
    const spaceAbove = rect.top - LIST_GAP;
    const opensUp = list.offsetHeight > spaceBelow && spaceAbove > spaceBelow;
    list.style.top = `${opensUp ? rect.top - LIST_GAP - list.offsetHeight : rect.bottom + LIST_GAP}px`;
    list.style.left = `${rect.left}px`;
    list.style.minWidth = `${rect.width}px`;
    list.style.visibility = 'visible';

    // 트리거가 스크롤로 움직이면 목록이 떨어져 보이므로 닫는다
    window.addEventListener('scroll', onClose, true);
    window.addEventListener('resize', onClose);
    return () => {
      window.removeEventListener('scroll', onClose, true);
      window.removeEventListener('resize', onClose);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <OptionList ref={listRef} role="listbox" id={listId}>
      {options.map((option, index) => (
        <Option
          key={option}
          id={`${listId}-${index}`}
          type="button"
          role="option"
          aria-selected={value === option}
          $active={index === activeIndex}
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => {
            // 포털이어도 React 이벤트는 Trigger로 전파돼, 막지 않으면 선택 직후 열기/닫기 토글이 다시 발동한다
            event.stopPropagation();
            onSelect(option, index);
          }}
        >
          {option}
        </Option>
      ))}
    </OptionList>,
    document.body,
  );
};

export default ListboxOptions;

const OptionList = styled.div`
  position: fixed;
  visibility: hidden;
  /* 트리거가 좁아도(예: '전체' 선택) 항목이 줄바꿈되지 않도록 내용에 맞춰 넓어진다 */
  width: max-content;
  display: flex;
  flex-direction: column;
  padding: 4px;
  border-radius: 12px;
  background-color: ${BackgroundColor};
  box-shadow:
    0px 10px 15px -3px rgba(23, 23, 23, 0.07),
    0px 4px 6px -2px rgba(23, 23, 23, 0.07);
  z-index: ${MODAL_Z_INDEX + 1};
`;

const Option = styled.button<{ $active: boolean }>`
  width: 100%;
  padding: 8px;
  white-space: nowrap;
  border: none;
  border-radius: 8px;
  background-color: ${(props) => (props.$active ? Fill.subtle : 'transparent')};
  text-align: left;
  color: ${Label.normal};
  cursor: pointer;
  ${typographyCss(Typography.body1Normal.regular)}

  &:hover {
    background-color: ${Fill.subtle};
  }
`;
