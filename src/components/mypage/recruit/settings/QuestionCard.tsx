import styled from 'styled-components';

import Button from '@common/button/Button';
import Checkbox from '@common/checkbox/Checkbox';
import { FieldDescription } from '@common/fieldStatus/FieldStatus';
import Radio from '@common/radio/Radio';
import Switch from '@common/switch/Switch';
import Textarea from '@common/textarea/Textarea';
import TextField from '@common/textField/TextField';
import RemoveCardButton, { RemoveCardButtonRow } from '@mypage/RemoveCardButton';
import { createId } from '@utils/listSync';
import { IcCircleClose, IcHandleDesktop, IcPlus } from '@assets/svg';
import useDragReorder from 'src/hooks/useDragReorder';
import { REQUIRED_FIELD_MESSAGE } from '@utils/constant';
import { BackgroundWhite, Black, Label, Line } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

import { QuestionType } from 'src/apis/recruitment';
import { RecruitQuestion } from '@utils/recruitQuestion';
import QuestionTypeSelect from './QuestionTypeSelect';

const CHOICE_TYPES: QuestionType[] = ['SINGLE_CHOICE', 'MULTIPLE_CHOICE'];

export const isChoiceType = (type: QuestionType | null) => !!type && CHOICE_TYPES.includes(type);

export const MIN_CHOICES = 2;

const toPositiveDigits = (value: string) => value.replace(/\D/g, '').replace(/^0+/, '');

export interface QuestionCardProps {
  index: number;
  question: RecruitQuestion;
  readOnly: boolean;
  // 수정 모드에서 [저장]을 누른 뒤부터 미완성 항목을 오류로 표시한다
  showErrors: boolean;
  onChange: (patch: Partial<RecruitQuestion>) => void;
  onRemove: () => void;
}

const QuestionCard = ({ index, question, readOnly, showErrors, onChange, onRemove }: QuestionCardProps) => {
  const choiceDrag = useDragReorder(question.choices, (choices) => onChange({ choices }), readOnly);

  const changeType = (type: QuestionType) => {
    onChange({
      type,
      choices: isChoiceType(type) && question.choices.length === 0 ? [{ id: createId(), text: '' }] : question.choices,
    });
  };

  const isTypeMissing = showErrors && !question.type;
  const isTitleMissing = showErrors && question.title.trim() === '';
  const isMaxLengthMissing = showErrors && question.type === 'LONG_TEXT' && question.maxLength === '';
  const isChoiceShort = showErrors && isChoiceType(question.type) && question.choices.length < MIN_CHOICES;

  const updateChoice = (id: string, text: string) => {
    onChange({ choices: question.choices.map((choice) => (choice.id === id ? { ...choice, text } : choice)) });
  };

  return (
    <Card>
      <Header>
        <CardTitle>문항 {index + 1}</CardTitle>
        <RequiredRow>
          <FieldLabel>필수</FieldLabel>
          <Switch
            aria-label={`문항 ${index + 1} 필수 여부`}
            checked={question.isRequired}
            disabled={readOnly}
            onChange={(isRequired) => onChange({ isRequired })}
          />
        </RequiredRow>
      </Header>
      <QuestionTypeSelect
        value={question.type}
        readOnly={readOnly}
        status={isTypeMissing ? 'negative' : 'normal'}
        description={isTypeMissing ? REQUIRED_FIELD_MESSAGE : undefined}
        onChange={changeType}
      />
      {question.type && (
        <>
          <TextField
            heading="질문"
            required
            placeholder="질문을 입력해주세요."
            value={question.title}
            readOnly={readOnly}
            status={isTitleMissing ? 'negative' : 'normal'}
            description={isTitleMissing ? REQUIRED_FIELD_MESSAGE : undefined}
            onChange={(event) => onChange({ title: event.target.value })}
          />
          <Textarea
            autoHeight
            heading="설명글"
            placeholder="문항 설명 텍스트 입력 (선택)"
            value={question.description}
            readOnly={readOnly}
            bottomTrailingContent={<BottomSpacer aria-hidden />}
            onChange={(event) => onChange({ description: event.target.value })}
          />
          {question.type === 'LONG_TEXT' && (
            <TextField
              heading="글자 수 제한 (공백 포함)"
              required
              inputMode="numeric"
              placeholder="숫자로 입력해주세요."
              value={question.maxLength}
              readOnly={readOnly}
              status={isMaxLengthMissing ? 'negative' : 'normal'}
              description={isMaxLengthMissing ? REQUIRED_FIELD_MESSAGE : undefined}
              onChange={(event) => onChange({ maxLength: toPositiveDigits(event.target.value) })}
              trailingContent={<Unit>자</Unit>}
            />
          )}
          {isChoiceType(question.type) && (
            <>
              <ChoiceGroup>
                <FieldLabel>선택지 문항</FieldLabel>
                {question.choices.map((choice, choiceIndex) => {
                  const isChoiceMissing = showErrors && choice.text.trim() === '';
                  return (
                    <div key={choice.id} {...choiceDrag.getItemProps(choiceIndex)}>
                      <TextField
                        aria-label={`선택지 ${choiceIndex + 1}`}
                        placeholder="문항 텍스트를 입력해주세요."
                        value={choice.text}
                        readOnly={readOnly}
                        status={isChoiceMissing ? 'negative' : 'normal'}
                        description={isChoiceMissing ? REQUIRED_FIELD_MESSAGE : undefined}
                        onChange={(event) => updateChoice(choice.id, event.target.value)}
                        leadingIcon={
                          readOnly ? (
                            <ChoiceMark>
                              {question.type === 'MULTIPLE_CHOICE' ? <Checkbox readOnly /> : <Radio />}
                            </ChoiceMark>
                          ) : (
                            <Handle {...choiceDrag.getHandleProps(choiceIndex)} aria-hidden>
                              <IcHandleDesktop width={22} height={22} />
                            </Handle>
                          )
                        }
                        trailingContent={
                          !readOnly && (
                            <ClearButton
                              type="button"
                              aria-label={`선택지 ${choiceIndex + 1} 삭제`}
                              onClick={() =>
                                onChange({ choices: question.choices.filter((item) => item.id !== choice.id) })
                              }
                            >
                              <IcCircleClose width={22} height={22} />
                            </ClearButton>
                          )
                        }
                      />
                    </div>
                  );
                })}
                {isChoiceShort && (
                  <ChoiceError $status="negative" aria-invalid tabIndex={-1}>
                    선택지를 {MIN_CHOICES}개 이상 입력해 주세요.
                  </ChoiceError>
                )}
              </ChoiceGroup>
              {!readOnly && (
                <AddChoiceButton
                  size="small"
                  color="assistive"
                  trailingIcon={<IcPlus width={16} height={16} />}
                  onClick={() => onChange({ choices: [...question.choices, { id: createId(), text: '' }] })}
                >
                  선택지 추가
                </AddChoiceButton>
              )}
            </>
          )}
        </>
      )}
      {!readOnly && (
        <RemoveCardButtonRow>
          <RemoveCardButton onClick={onRemove} />
        </RemoveCardButtonRow>
      )}
    </Card>
  );
};

export default QuestionCard;

const Card = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  padding: 20px;
  border-radius: 14px;
  box-shadow: inset 0 0 0 1px ${Line.subtle};
  background-color: ${BackgroundWhite.secondary};
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
  width: 100%;
`;

const CardTitle = styled.h3`
  margin: 0;
  color: ${Black.b900};
  ${typographyCss(Typography.heading2.bold)}
`;

const RequiredRow = styled.div`
  display: flex;
  flex: 1 0 0;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  min-width: 0;
`;

const FieldLabel = styled.p`
  margin: 0;
  color: ${Label.neutral};
  ${typographyCss(Typography.label1Normal.bold)}
`;

const Unit = styled.span`
  flex-shrink: 0;
  padding: 0 4px;
  color: ${Label.assistive};
  ${typographyCss(Typography.body1Normal.medium)}
`;

const BottomSpacer = styled.span`
  display: block;
  height: 24px;
`;

const ChoiceGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
`;

const ChoiceMark = styled.span`
  display: flex;
  padding: 1px;
  pointer-events: none;
`;

const Handle = styled.span`
  display: flex;
  color: ${Label.normal};
  cursor: grab;
`;

const ClearButton = styled.button`
  display: flex;
  flex-shrink: 0;
  padding: 0;
  border: none;
  background: none;
  color: ${Label.alternative};
  cursor: pointer;
`;

// [저장] 시 첫 오류로 스크롤할 수 있도록 aria-invalid를 단 안내 문구
const ChoiceError = styled(FieldDescription)`
  outline: none;
`;

const AddChoiceButton = styled(Button)`
  align-self: flex-start;
`;
