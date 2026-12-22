import { RefObject, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import styled from 'styled-components';

import { MODAL_Z_INDEX } from '@common/modalOverlay/ModalOverlay';
import ScrollArea from '@common/scrollArea/ScrollArea';
import { BackgroundColor, Fill, Label } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

const LIST_GAP = 4;
const SCROLLBAR_SPACE = 20;
const MIN_VISIBLE_HEIGHT = 168;

export interface ListboxOptionsProps {
  anchorRef: RefObject<HTMLElement>;
  listRef: RefObject<HTMLDivElement>;
  listId: string;
  options: string[];
  value: string;
  activeIndex: number;
  onSelect: (option: string, index: number) => void;
}

// 모달의 스크롤 영역 안에서 잘리지 않도록 body에 띄우고, 아래 공간이 아주 좁을 때만 위로 펼친다
const ListboxOptions = ({ anchorRef, listRef, listId, options, value, activeIndex, onSelect }: ListboxOptionsProps) => {
  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const list = listRef.current;
    if (!anchor || !list) return;

    const rect = anchor.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - LIST_GAP;
    const spaceAbove = rect.top - LIST_GAP;
    const fitsBelow = list.offsetHeight <= spaceBelow || spaceBelow >= MIN_VISIBLE_HEIGHT;
    const opensUp = !fitsBelow && spaceAbove > spaceBelow;
    const maxHeight = opensUp ? spaceAbove : spaceBelow;
    if (list.offsetHeight > maxHeight) list.style.setProperty('--listbox-scrollbar-space', `${SCROLLBAR_SPACE}px`);
    list.style.maxHeight = `${maxHeight}px`;
    list.style.minWidth = `${rect.width}px`;
    list.style.zIndex = `${anchor.closest('[aria-modal="true"]') ? MODAL_Z_INDEX + 1 : 1000}`;

    // 페이지 기준 좌표로 붙여 페이지 스크롤에는 그대로 함께 움직이고, 모달처럼 안쪽 영역이 스크롤될 때만 위치를 다시 잡는다
    const followAnchor = () => {
      const anchorRect = anchor.getBoundingClientRect();
      const top = opensUp ? anchorRect.top - LIST_GAP - list.offsetHeight : anchorRect.bottom + LIST_GAP;
      list.style.top = `${top + window.scrollY}px`;
      list.style.left = `${anchorRect.left + window.scrollX}px`;
    };
    followAnchor();
    list.style.visibility = 'visible';

    const handleScroll = (event: Event) => {
      if (event.target === document || (event.target instanceof Node && list.contains(event.target))) return;
      followAnchor();
    };
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', followAnchor);
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', followAnchor);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.getElementById(`${listId}-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
  }, [listId, activeIndex]);

  return createPortal(
    <OptionList ref={listRef} role="listbox" id={listId}>
      <OptionScrollArea>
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
      </OptionScrollArea>
    </OptionList>,
    document.body,
  );
};

export default ListboxOptions;

const OptionList = styled.div`
  position: absolute;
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
`;

const OptionScrollArea = styled(ScrollArea)`
  flex: 1 1 auto;
`;

const Option = styled.button<{ $active: boolean }>`
  display: block;
  width: 100%;
  padding: 8px;
  padding-right: calc(8px + var(--listbox-scrollbar-space, 0px));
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
