import { InputHTMLAttributes, MouseEvent, ReactNode, useId, useRef } from 'react';
import styled from 'styled-components';

import { Fill, Label, Line, Orange, Status } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';
import {
  FieldDescription,
  FieldHeadingGroup,
  FieldStatus,
  FieldStatusIcon,
  getDescribedBy,
  getFieldBackground,
  getFieldBoxShadow,
} from '@common/fieldStatus/FieldStatus';

interface TrailingButtonConfig {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
}

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  className?: string;
  status?: FieldStatus;
  heading?: string;
  required?: boolean;
  description?: string;
  caption?: string;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  trailingButton?: TrailingButtonConfig;
  trailingContent?: ReactNode;
}

const TextField = ({
  className,
  status = 'normal',
  heading,
  required = false,
  description,
  caption,
  leadingIcon,
  trailingIcon,
  trailingButton,
  trailingContent,
  disabled = false,
  readOnly = false,
  id,
  ...inputProps
}: TextFieldProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = description ? `${inputId}-description` : undefined;
  const captionId = caption ? `${inputId}-caption` : undefined;
  const inputRef = useRef<HTMLInputElement>(null);
  const leadingRef = useRef<HTMLSpanElement>(null);

  // 상자 여백·단위 글자 등을 눌러도 입력이 시작되게 한다 (앞쪽 아이콘은 드래그 핸들 등으로 쓰여 제외)
  const focusInput = (event: MouseEvent<HTMLDivElement>) => {
    const input = inputRef.current;
    const target = event.target as HTMLElement;
    if (!input || disabled || readOnly) return;
    if (target.closest('input, textarea, button, a, select') || leadingRef.current?.contains(target)) return;
    event.preventDefault();
    input.focus();
  };

  return (
    <Wrapper className={className}>
      {(heading || caption) && (
        <FieldHeadingGroup>
          {heading && (
            <Heading>
              <HeadingLabel htmlFor={inputId}>{heading}</HeadingLabel>
              {required && <Required>*</Required>}
            </Heading>
          )}
          {caption && (
            <FieldDescription id={captionId} $status="normal">
              {caption}
            </FieldDescription>
          )}
        </FieldHeadingGroup>
      )}
      <InputRow>
        <InputWrapper
          $status={status}
          $disabled={disabled}
          $readOnly={readOnly}
          $attached={!!trailingButton}
          onMouseDown={focusInput}
        >
          {leadingIcon && (
            <IconSlot ref={leadingRef} $color={Label.alternative}>
              {leadingIcon}
            </IconSlot>
          )}
          <Input
            ref={inputRef}
            id={inputId}
            disabled={disabled}
            readOnly={readOnly}
            aria-invalid={status === 'negative'}
            aria-describedby={getDescribedBy(captionId, descriptionId)}
            $readOnly={readOnly}
            {...inputProps}
          />
          <FieldStatusIcon status={status} />
          {!trailingButton && status === 'normal' && (trailingContent ?? trailingIcon ?? null)}
        </InputWrapper>
        {trailingButton && (
          <TrailingButton type="button" onClick={trailingButton.onClick} disabled={trailingButton.disabled}>
            {trailingButton.label}
          </TrailingButton>
        )}
      </InputRow>
      {description && (
        <FieldDescription id={descriptionId} $status={status}>
          {description}
        </FieldDescription>
      )}
    </Wrapper>
  );
};

export default TextField;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
`;

const Heading = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
`;

const HeadingLabel = styled.label`
  color: ${Label.neutral};
  ${typographyCss(Typography.label1Normal.bold)}
`;

const Required = styled.span`
  color: ${Status.negative};
  ${typographyCss(Typography.label1Normal.medium)}
`;

const InputRow = styled.div`
  display: flex;
  align-items: stretch;
  width: 100%;
`;

const InputWrapper = styled.div<{
  $status: FieldStatus;
  $disabled: boolean;
  $readOnly: boolean;
  $attached: boolean;
}>`
  position: relative;
  display: flex;
  flex: 1 0 0;
  align-items: center;
  gap: 8px;
  min-width: 0;
  min-height: 24px;
  padding: 12px;
  border-radius: ${(props) => (props.$attached ? '12px 0 0 12px' : '12px')};
  background-color: ${(props) => getFieldBackground(props.$disabled)};
  box-shadow: ${(props) => getFieldBoxShadow(props.$status, props.$disabled)};

  ${(props) =>
    !props.$readOnly &&
    !props.$disabled &&
    `
    cursor: text;
  `}

  ${(props) =>
    !props.$readOnly &&
    `
    &:focus-within {
      box-shadow: inset 0 0 0 2px rgba(71, 172, 255, 0.43);
    }
  `}
`;

const Input = styled.input<{ $readOnly?: boolean }>`
  flex: 1 0 0;
  min-width: 0;
  padding: 0 4px;
  border: none;
  outline: none;
  background: none;
  color: ${Label.normal};
  pointer-events: ${(props) => (props.$readOnly ? 'none' : 'auto')};
  cursor: ${(props) => (props.$readOnly ? 'default' : 'text')};
  ${typographyCss(Typography.body1Normal.regular)}

  &::placeholder {
    color: ${Label.assistive};
  }

  &:disabled {
    color: ${Label.disable};
    cursor: not-allowed;
  }

  &:disabled::placeholder {
    color: ${Label.disable};
  }
`;

const IconSlot = styled.span<{ $color: string }>`
  display: flex;
  flex-shrink: 0;
  color: ${(props) => props.$color};
`;

const TrailingButton = styled.button`
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  min-width: 80px;
  padding: 12px 16px;
  border: none;
  border-radius: 0 12px 12px 0;
  box-shadow:
    inset 0 1px 0 ${Line.normal},
    inset -1px 0 0 ${Line.normal},
    inset 0 -1px 0 ${Line.normal},
    0 1px 2px rgba(0, 0, 0, 0.03);
  background: none;
  color: ${Orange.o500};
  cursor: pointer;
  ${typographyCss(Typography.body1Normal.bold)}

  &:disabled {
    box-shadow:
      inset 0 1px 0 ${Line.subtle},
      inset -1px 0 0 ${Line.subtle},
      inset 0 -1px 0 ${Line.subtle},
      0 1px 2px rgba(0, 0, 0, 0.03);
    background-color: ${Fill.subtle};
    color: ${Label.assistive};
    cursor: not-allowed;
  }
`;
