import { useId } from 'react';
import styled from 'styled-components';

import DateTimeInput from '@common/dateTimeInput/DateTimeInput';
import { FieldDescription, FieldStatus } from '@common/fieldStatus/FieldStatus';
import { IcLineHorizontal } from '@assets/svg';
import { Label, Status } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

export interface DateRangeInputProps {
  className?: string;
  heading?: string;
  required?: boolean;
  value: [string, string];
  onChange: (value: [string, string]) => void;
  startPlaceholder?: string;
  endPlaceholder?: string;
  status?: FieldStatus;
  description?: string;
}

const DateRangeInput = ({
  className,
  heading,
  required = false,
  value,
  onChange,
  startPlaceholder = '날짜 선택',
  endPlaceholder = '날짜 선택',
  status = 'normal',
  description,
}: DateRangeInputProps) => {
  const descriptionId = useId();
  const [start, end] = value;

  return (
    <Wrapper className={className}>
      {heading && (
        <Heading>
          <HeadingLabel>{heading}</HeadingLabel>
          {required && <Required>*</Required>}
        </Heading>
      )}
      <InputRow>
        <InputItem>
          <DateTimeInput
            placeholder={startPlaceholder}
            aria-label="시작일"
            aria-describedby={description ? descriptionId : undefined}
            value={start}
            onChange={(next) => onChange([next, end])}
            status={status}
          />
        </InputItem>
        <Divider width={16} height={16} />
        <InputItem>
          <DateTimeInput
            placeholder={endPlaceholder}
            aria-label="종료일"
            aria-describedby={description ? descriptionId : undefined}
            value={end}
            min={start || undefined}
            onChange={(next) => onChange([start, next])}
            status={status}
          />
        </InputItem>
      </InputRow>
      {description && (
        <FieldDescription id={descriptionId} $status={status}>
          {description}
        </FieldDescription>
      )}
    </Wrapper>
  );
};

export default DateRangeInput;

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

const HeadingLabel = styled.span`
  color: ${Label.neutral};
  ${typographyCss(Typography.label1Normal.bold)}
`;

const Required = styled.span`
  color: ${Status.negative};
  ${typographyCss(Typography.label1Normal.medium)}
`;

const InputRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
`;

const InputItem = styled.div`
  flex: 1 0 0;
  min-width: 0;
`;

const Divider = styled(IcLineHorizontal)`
  flex-shrink: 0;
  color: ${Label.assistive};
`;
