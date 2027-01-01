import { ChangeEvent, KeyboardEvent, useRef, useState } from 'react';
import styled from 'styled-components';

import Chip from '@common/chip/Chip';
import { IcCircleExclamation } from '@assets/svg';
import { Label, Line, State } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

const ChipInput = ({
  value,
  onChange,
  placeholder = '이름을 입력해 주세요.',
  disabled = false,
  invalid = false,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
}) => {
  const [draft, setDraft] = useState('');
  const isComposingRef = useRef(false);

  const removeTag = (index: number) => onChange(value.filter((_, i) => i !== index));

  const addTags = (tags: string[]) => {
    const newTags = Array.from(new Set(tags.filter((tag) => !value.includes(tag))));
    if (newTags.length > 0) {
      onChange([...value, ...newTags]);
    }
  };

  const commitDraft = () => {
    const trimmed = draft.trim();
    if (trimmed) addTags([trimmed]);
    setDraft('');
  };

  // keydown에서 스페이스/쉼표를 가로채면, 한글 조합을 끝내는 경계 키의 isComposing 값이
  // 브라우저마다 달라 조합 중이던 글자가 씹히거나 중복되는 문제가 있었다. 스페이스/쉼표는
  // 한글 조합에 절대 포함되지 않는 문자라, onChange로 들어온 문자열에 이미 그 값이 나타난
  // 시점엔 항상 조합이 끝나 있다는 게 보장되므로, 값 자체에서 구분자를 찾아 태그로 분리한다.
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    const parts = raw.split(/[ ,]+/);
    if (parts.length === 1) {
      setDraft(raw);
      return;
    }
    const segments = parts
      .slice(0, -1)
      .map((part) => part.trim())
      .filter(Boolean);
    addTags(segments);
    setDraft(parts[parts.length - 1]);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isComposingRef.current) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      commitDraft();
    } else if (event.key === 'Backspace' && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <Wrapper $invalid={invalid}>
      {value.map((tag, index) =>
        disabled ? (
          <Chip key={`${tag}-${index}`} size="xsmall">
            {tag}
          </Chip>
        ) : (
          <Chip
            key={`${tag}-${index}`}
            size="xsmall"
            trailingIcon={
              <RemoveIcon type="button" onClick={() => removeTag(index)} aria-label={`${tag} 삭제`}>
                ×
              </RemoveIcon>
            }
          >
            {tag}
          </Chip>
        ),
      )}
      {!disabled && (
        <Input
          value={draft}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onCompositionStart={() => {
            isComposingRef.current = true;
          }}
          onCompositionEnd={() => {
            isComposingRef.current = false;
          }}
          onBlur={commitDraft}
          placeholder={value.length === 0 ? placeholder : ''}
          aria-invalid={invalid}
        />
      )}
      {invalid && (
        <IconSlot>
          <IcCircleExclamation width={22} height={22} />
        </IconSlot>
      )}
    </Wrapper>
  );
};

export default ChipInput;

const Wrapper = styled.div<{ $invalid: boolean }>`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 24px;
  padding: 12px;
  border-radius: 12px;
  box-shadow: ${(props) =>
    props.$invalid
      ? 'inset 0 0 0 1px rgba(255, 0, 0, 0.28), 0 1px 2px -1px rgba(23, 23, 23, 0.1)'
      : `inset 0 0 0 1px ${Line.normal}, 0 1px 2px -1px rgba(23, 23, 23, 0.1)`};

  &:focus-within {
    box-shadow: inset 0 0 0 2px rgba(71, 172, 255, 0.43);
  }
`;

const Input = styled.input`
  flex: 1 0 80px;
  min-width: 0;
  padding: 0 4px;
  border: none;
  outline: none;
  background: none;
  color: ${Label.normal};
  ${typographyCss(Typography.body1Normal.regular)}

  &::placeholder {
    color: ${Label.assistive};
  }
`;

const RemoveIcon = styled.button`
  border: none;
  background: none;
  padding: 0;
  font-size: 12px;
  line-height: 1;
  color: inherit;
  cursor: pointer;
`;

const IconSlot = styled.span`
  display: flex;
  flex-shrink: 0;
  color: ${State.error};
`;
