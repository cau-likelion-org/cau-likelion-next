import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import styled from 'styled-components';

import TextField from '@common/textField/TextField';
import Button from '@common/button/Button';
import EmptyState from '@common/emptyState/EmptyState';
import LinearLoading from '@common/loading/LinearLoading';
import LoadingArea from '@common/loading/LoadingArea';
import { RoundPartsResponse, createRoundParts, getRoundParts, updateRoundParts } from 'src/apis/recruitment';
import useNotifyDirtyChange from 'src/hooks/useNotifyDirtyChange';
import useRequiredFieldsSave from 'src/hooks/useRequiredFieldsSave';
import useTokenStore from 'src/store/useTokenStore';
import { excludeCommonPart } from '@utils/index';
import { REQUIRED_FIELD_MESSAGE } from '@utils/constant';
import { BackgroundWhite, Black, Label, Line } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

export const ROUND_PARTS_QUERY_KEY = ['recruitRoundParts'];

export interface GenerationSettingSectionProps {
  onSaved: (isUpdate: boolean) => void;
  onSaveFailed: () => void;
  onDirtyChange?: (isDirty: boolean) => void;
}

type Quotas = Record<number, string>;

const toDigits = (value: string) => value.replace(/\D/g, '');

interface GenerationSettingFormProps extends GenerationSettingSectionProps {
  roundParts: RoundPartsResponse | null;
}

const GenerationSettingForm = ({ roundParts, onSaved, onSaveFailed, onDirtyChange }: GenerationSettingFormProps) => {
  const tokenState = useTokenStore((state) => state.token);
  const queryClient = useQueryClient();
  const parts = excludeCommonPart(
    (roundParts?.parts ?? []).map((part) => ({ ...part, id: part.partId, name: part.partName })),
  );
  const [savedQuotas, setSavedQuotas] = useState<Quotas>(() =>
    Object.fromEntries(
      parts.filter((part) => part.headCount !== null).map((part) => [part.id, String(part.headCount)]),
    ),
  );
  const [quotas, setQuotas] = useState(savedQuotas);
  const hasSaved = parts.some((part) => part.roundPartId !== null);
  const [isEditing, setIsEditing] = useState(!hasSaved);
  useNotifyDirtyChange(JSON.stringify(quotas) !== JSON.stringify(savedQuotas), onDirtyChange);

  const generationNumber = roundParts ? String(roundParts.generation) : '';
  const isFilled = parts.length > 0 && parts.every((part) => !!quotas[part.id]);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const { showErrors, validate, hideErrors } = useRequiredFieldsSave(wrapperRef);

  // 처음 정원을 넣는 파트는 등록, 이미 등록된 파트는 수정으로 나눠 보낸다
  const saveMutation = useMutation({
    mutationFn: async (nextQuotas: Quotas) => {
      const toItem = (part: (typeof parts)[number]) => ({ partId: part.id, headCount: Number(nextQuotas[part.id]) });
      const created = parts.filter((part) => part.roundPartId === null).map(toItem);
      const updated = parts.filter((part) => part.roundPartId !== null).map(toItem);
      if (created.length) await createRoundParts(created, tokenState);
      if (updated.length) await updateRoundParts(updated, tokenState);
    },
    onSuccess: (_, nextQuotas) => {
      queryClient.invalidateQueries({ queryKey: ROUND_PARTS_QUERY_KEY });
      setSavedQuotas(nextQuotas);
      setIsEditing(false);
      onSaved(hasSaved);
    },
    onError: onSaveFailed,
  });

  const requestSave = () => {
    if (!validate(!isFilled)) return;
    saveMutation.mutate(quotas);
  };

  const handleCancel = () => {
    hideErrors();
    setQuotas(savedQuotas);
    setIsEditing(false);
  };

  const updateQuota = (partId: number, quota: string) => {
    setQuotas((prev) => ({ ...prev, [partId]: quota }));
  };

  return (
    <Wrapper ref={wrapperRef}>
      <Field>
        <SectionTitle>모집 기수</SectionTitle>
        <GenerationField
          aria-label="모집 기수"
          value={generationNumber}
          disabled
          trailingContent={<GenerationUnit>기</GenerationUnit>}
        />
      </Field>
      <QuotaGroup>
        <SectionTitle>파트별 모집 정원</SectionTitle>
        <Card>
          {parts.length > 0 ? (
            parts.map((part) => (
              <TextField
                key={part.id}
                heading={part.name}
                inputMode="numeric"
                placeholder="숫자로 입력해주세요."
                value={quotas[part.id] ?? ''}
                readOnly={!isEditing}
                status={showErrors && !quotas[part.id] ? 'negative' : 'normal'}
                description={showErrors && !quotas[part.id] ? REQUIRED_FIELD_MESSAGE : undefined}
                onChange={(event) => updateQuota(part.id, toDigits(event.target.value))}
                trailingContent={<Unit>명</Unit>}
              />
            ))
          ) : (
            <EmptyMessage>
              {roundParts
                ? `${roundParts.generation}기에 파트가 없습니다. 전체회원/파트관리 페이지에서 파트를 먼저 생성해 주세요.`
                : '생성된 기수가 없습니다. 전체회원/파트관리 페이지에서 기수를 먼저 생성해 주세요.'}
            </EmptyMessage>
          )}
          <Caption>전체회원/파트관리 페이지에서 설정한 파트만 불러와집니다.</Caption>
        </Card>
      </QuotaGroup>
      <Actions>
        {isEditing ? (
          <>
            {hasSaved && (
              <Button color="assistive" onClick={handleCancel}>
                취소
              </Button>
            )}
            <Button disabled={!hasSaved && !isFilled} loading={saveMutation.isPending} onClick={requestSave}>
              저장
            </Button>
          </>
        ) : (
          <Button variant="outlined" onClick={() => setIsEditing(true)}>
            수정
          </Button>
        )}
      </Actions>
    </Wrapper>
  );
};

const GenerationSettingSection = (props: GenerationSettingSectionProps) => {
  const tokenState = useTokenStore((state) => state.token);
  const { data, isPending, isError } = useQuery({
    queryKey: ROUND_PARTS_QUERY_KEY,
    queryFn: () => getRoundParts(tokenState),
  });

  if (isPending) {
    return (
      <LoadingArea minHeight={300}>
        <LinearLoading />
      </LoadingArea>
    );
  }
  if (isError) return <EmptyState variant="error" />;
  return <GenerationSettingForm roundParts={data} {...props} />;
};

export default GenerationSettingSection;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 42px;
  width: 100%;
  padding: 38px 14px;
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
`;

const QuotaGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 100%;
`;

const SectionTitle = styled.h2`
  margin: 0;
  color: ${Black.b900};
  ${typographyCss(Typography.title3.bold)}
`;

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

const Unit = styled.span`
  flex-shrink: 0;
  padding: 0 4px;
  color: ${Label.assistive};
  ${typographyCss(Typography.body1Normal.medium)}
`;

const GenerationField = styled(TextField)`
  input:disabled {
    color: ${Label.alternative};
    cursor: default;
  }
`;

const GenerationUnit = styled(Unit)`
  opacity: 0.22;
`;

const EmptyMessage = styled.p`
  margin: 0;
  color: ${Label.alternative};
  ${typographyCss(Typography.body1Normal.medium)}
`;

const Caption = styled.p`
  margin: 0;
  color: ${Label.alternative};
  ${typographyCss(Typography.caption1.regular)}
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 20px;
  width: 100%;
`;
