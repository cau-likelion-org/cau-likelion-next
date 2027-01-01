import { useState } from 'react';
import styled, { css } from 'styled-components';

import { Generation, MemberResponse, MemberRole, MemberUpdateRequest } from '@@types/request';
import TextField from '@common/textField/TextField';
import LoadingArea from '@common/loading/LoadingArea';
import { FieldDescription } from '@common/fieldStatus/FieldStatus';
import EmptyState from '@common/emptyState/EmptyState';
import PaginationNavigation from '@common/pagination/PaginationNavigation';
import Button from '@common/button/Button';
import TextSelect from '@common/select/TextSelect';
import ListboxSelect from '@common/select/ListboxSelect';
import EditButton from '@mypage/admin/EditButton';
import Alert from '@common/alert/Alert';
import { IcSearch } from '@assets/svg';
import { NUMERIC_ONLY_REGEX, ROLE_LABEL } from '@utils/constant';
import { excludeCommonPart, invertRecord } from '@utils/index';
import { isEmailFormatInvalid } from '@utils/validation';
import usePagedItems from 'src/hooks/usePagedItems';
import { Black, Label, Line } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

export const ALL_FILTER = '전체';
const NO_PART_LABEL = '소속 없음';
// 이메일 중복 검사가 필터 범위 전체를 봐야 해서 전체를 받아 나누고, 크기는 서버 기본값(10명)에 맞춘다
const PAGE_SIZE = 10;
const ROLE_OPTIONS: MemberRole[] = ['BABY_LION', 'ADULT_LION', 'STAFF', 'PRESIDENT', 'ADMIN'];
const ROLE_BY_LABEL: Partial<Record<string, MemberRole>> = invertRecord(ROLE_LABEL);

export interface MemberEditUpdate {
  id: number;
  form: MemberUpdateRequest;
}

export interface MemberSaveFailure {
  id: number;
  status?: number;
}

// 저장 요청 일부(회원별 update/delete)가 실패했을 때, 실패한 회원 id를 함께 전달하기 위한 에러
export class MemberSaveError extends Error {
  failures: MemberSaveFailure[];

  constructor(failures: MemberSaveFailure[]) {
    super('일부 회원 정보를 저장하지 못했습니다.');
    this.name = 'MemberSaveError';
    this.failures = failures;
  }
}

interface MemberFilterConfig {
  value: string;
  options: string[];
  onChange: (value: string) => void;
}

interface EditValue {
  name?: string;
  email?: string;
  role?: MemberRole;
  partId?: number | null;
  // "마지막 활동 기수"는 API에 별도 수정 필드가 없다. 화면 표시·파트 재탐색용으로만 쓰고,
  // 실제로는 (파트가 기수에 종속되므로) 같은 이름의 파트를 새 기수에서 찾아 partId로 저장한다.
  generationNumber?: string;
}

const isEditEmpty = (edit: EditValue) =>
  edit.name === undefined &&
  edit.email === undefined &&
  edit.role === undefined &&
  edit.partId === undefined &&
  edit.generationNumber === undefined;

interface MemberSectionProps {
  members: MemberResponse[];
  generations: Generation[];
  isLoading?: boolean;
  isError?: boolean;
  nameQuery: string;
  onNameQueryChange: (value: string) => void;
  generationFilter: MemberFilterConfig;
  partFilter: MemberFilterConfig;
  roleFilter: MemberFilterConfig;
  onSave?: (updates: MemberEditUpdate[], deleteIds: number[]) => void | Promise<unknown>;
  isSaving?: boolean;
}

const MemberSection = ({
  members,
  generations,
  isLoading = false,
  isError = false,
  nameQuery,
  onNameQueryChange,
  generationFilter,
  partFilter,
  roleFilter,
  onSave,
  isSaving,
}: MemberSectionProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [edits, setEdits] = useState<Map<number, EditValue>>(new Map());
  const [deletions, setDeletions] = useState<Set<number>>(new Set());
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
  // 저장 시 실패로 확인된(주로 서버가 새로 잡아낸 중복 이메일) 회원 id
  const [conflictIds, setConflictIds] = useState<Set<number>>(new Set());
  const [saveError, setSaveError] = useState('');

  const startEdit = () => {
    setEdits(new Map());
    setDeletions(new Set());
    setConflictIds(new Set());
    setSaveError('');
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setEdits(new Map());
    setDeletions(new Set());
    setIsEditing(false);
  };

  const confirmDelete = () => {
    if (deleteTargetId === null) return;
    setEdits((prev) => {
      const next = new Map(prev);
      next.delete(deleteTargetId);
      return next;
    });
    setDeletions((prev) => new Set(prev).add(deleteTargetId));
    setDeleteTargetId(null);
  };

  const changeName = (member: MemberResponse, name: string) => {
    setEdits((prev) => {
      const next = new Map(prev);
      const current = { ...(next.get(member.id) ?? {}) };
      if (name === member.name) delete current.name;
      else current.name = name;
      if (isEditEmpty(current)) next.delete(member.id);
      else next.set(member.id, current);
      return next;
    });
  };

  const changeEmail = (member: MemberResponse, email: string) => {
    setEdits((prev) => {
      const next = new Map(prev);
      const current = { ...(next.get(member.id) ?? {}) };
      if (email === member.email) delete current.email;
      else current.email = email;
      if (isEditEmpty(current)) next.delete(member.id);
      else next.set(member.id, current);
      return next;
    });
    setConflictIds((prev) => {
      if (!prev.has(member.id)) return prev;
      const next = new Set(prev);
      next.delete(member.id);
      return next;
    });
  };

  const getEffectiveEmail = (member: MemberResponse) => edits.get(member.id)?.email ?? member.email;

  // 화면에 보이는 목록(현재 필터 범위) 안에서의 중복만 검사한다 — 필터 밖 회원과의 중복은 저장 시 서버 응답으로 잡는다
  const isEmailDuplicate = (member: MemberResponse) => {
    const email = getEffectiveEmail(member).trim().toLowerCase();
    if (!email) return false;
    return members.some((other) => other.id !== member.id && getEffectiveEmail(other).trim().toLowerCase() === email);
  };

  // 기수는 파트에 종속되므로(파트가 바뀌면 기수도 바뀜), 입력한 기수에 실제로 존재하는 파트가 있을 때만
  // 같은 이름의 파트를 그 기수에서 찾아 partId로 반영한다. 값이 아직 유효한 기수가 아니면 파트는 건드리지 않는다.
  const changeGeneration = (member: MemberResponse, rawValue: string, currentPartName: string) => {
    if (!NUMERIC_ONLY_REGEX.test(rawValue)) return;
    const targetGeneration = generations.find((generation) => String(generation.number) === rawValue);
    setEdits((prev) => {
      const next = new Map(prev);
      const current = { ...(next.get(member.id) ?? {}) };
      if (rawValue === String(member.generationNumber ?? '')) delete current.generationNumber;
      else current.generationNumber = rawValue;

      if (targetGeneration) {
        const matchedPart = targetGeneration.parts.find((part) => part.name === currentPartName);
        const resolvedPartId = matchedPart ? matchedPart.id : null;
        if (resolvedPartId === member.partId) delete current.partId;
        else current.partId = resolvedPartId;
      }

      if (isEditEmpty(current)) next.delete(member.id);
      else next.set(member.id, current);
      return next;
    });
  };

  const changeRole = (member: MemberResponse, label: string) => {
    const role = ROLE_BY_LABEL[label];
    if (!role) return;
    setEdits((prev) => {
      const next = new Map(prev);
      const current = { ...(next.get(member.id) ?? {}) };
      if (role === member.role) delete current.role;
      else current.role = role;
      if (isEditEmpty(current)) next.delete(member.id);
      else next.set(member.id, current);
      return next;
    });
  };

  const changePart = (member: MemberResponse, label: string, parts: { id: number; name: string }[]) => {
    const partId = label === NO_PART_LABEL ? null : (parts.find((part) => part.name === label)?.id ?? null);
    setEdits((prev) => {
      const next = new Map(prev);
      const current = { ...(next.get(member.id) ?? {}) };
      if (partId === member.partId) delete current.partId;
      else current.partId = partId;
      if (isEditEmpty(current)) next.delete(member.id);
      else next.set(member.id, current);
      return next;
    });
  };

  const visibleMembers = members.filter((member) => !deletions.has(member.id));
  const { currentPage, totalPage, pageItems: pageMembers, setPage } = usePagedItems(visibleMembers, PAGE_SIZE);
  const withPageReset =
    <T,>(onChange: (value: T) => void) =>
    (value: T) => {
      onChange(value);
      setPage(1);
    };
  const isAnyInvalid = visibleMembers.some(
    (member) => isEmailFormatInvalid(getEffectiveEmail(member)) || isEmailDuplicate(member),
  );

  const handleSave = async () => {
    if (isAnyInvalid) return;
    const updates: MemberEditUpdate[] = Array.from(edits, ([id, edit]) => {
      const member = members.find((item) => item.id === id);
      return {
        id,
        form: {
          name: edit.name ?? member?.name ?? '',
          email: edit.email ?? member?.email ?? '',
          role: edit.role ?? member?.role ?? 'BABY_LION',
          partId: edit.partId !== undefined ? edit.partId : (member?.partId ?? null),
        },
      };
    });
    const deleteIds = Array.from(deletions);
    setConflictIds(new Set());
    setSaveError('');
    try {
      await onSave?.(updates, deleteIds);
      setIsEditing(false);
      setEdits(new Map());
      setDeletions(new Set());
    } catch (error) {
      if (error instanceof MemberSaveError) {
        // 400(형식)은 저장 전 클라이언트 검증으로 이미 걸러지므로, 여기 남는 건 사실상 409(중복)다
        setConflictIds(new Set(error.failures.map((failure) => failure.id)));
        if (error.failures.some((failure) => failure.status !== 400 && failure.status !== 409)) {
          setSaveError('일부 회원 정보를 저장하지 못했습니다. 다시 시도해 주세요.');
        }
      } else {
        setSaveError('회원 정보 저장에 실패했습니다. 다시 시도해 주세요.');
      }
    }
  };

  return (
    <Wrapper>
      <Header>
        <Title>전체 회원 관리</Title>
        {onSave &&
          (isEditing ? (
            <ButtonGroup>
              <Button color="assistive" size="small" onClick={cancelEdit} disabled={isSaving}>
                취소
              </Button>
              <Button size="small" onClick={handleSave} loading={isSaving} disabled={isAnyInvalid}>
                저장
              </Button>
            </ButtonGroup>
          ) : (
            <EditButton onClick={startEdit} />
          ))}
      </Header>

      {isEditing && saveError && <FieldDescription $status="negative">{saveError}</FieldDescription>}

      <FilterRow>
        <SearchField
          heading="이름 검색"
          placeholder="텍스트를 입력해 주세요."
          leadingIcon={<IcSearch width={22} height={22} />}
          value={nameQuery}
          onChange={(event) => withPageReset(onNameQueryChange)(event.target.value)}
        />
        <ListboxSelect
          heading="기수 구분"
          options={[ALL_FILTER, ...generationFilter.options]}
          value={generationFilter.value}
          onChange={withPageReset(generationFilter.onChange)}
        />
        <ListboxSelect
          heading="파트 구분"
          options={[ALL_FILTER, ...partFilter.options]}
          value={partFilter.value}
          onChange={withPageReset(partFilter.onChange)}
        />
        <ListboxSelect
          heading="권한 구분"
          options={[ALL_FILTER, ...roleFilter.options]}
          value={roleFilter.value}
          onChange={withPageReset(roleFilter.onChange)}
        />
      </FilterRow>

      <Table>
        <HeaderRow $editing={isEditing}>
          <HeadCell>이름</HeadCell>
          <HeadCell>마지막 활동 기수</HeadCell>
          <HeadCell>파트</HeadCell>
          <HeadCell>로그인 이메일</HeadCell>
          <HeadCell>권한</HeadCell>
          {isEditing && <span aria-hidden />}
        </HeaderRow>

        {isLoading ? (
          <LoadingArea minHeight={240} />
        ) : isError ? (
          <TableEmptyState variant="error" />
        ) : visibleMembers.length === 0 ? (
          <TableEmptyState message="조건에 맞는 회원이 없습니다." />
        ) : (
          <Body>
            {pageMembers.map((member, index) => {
              const edit = edits.get(member.id);
              const generationValue = edit?.generationNumber ?? String(member.generationNumber ?? '');
              const effectiveGenerationNumber =
                edit?.generationNumber !== undefined ? Number(edit.generationNumber) : member.generationNumber;
              const generationParts = excludeCommonPart(
                generations.find((g) => g.number === effectiveGenerationNumber)?.parts ?? [],
              );
              const roleValue = ROLE_LABEL[edit?.role ?? member.role];
              const partId = edit?.partId !== undefined ? edit.partId : member.partId;
              const partValue = generationParts.find((part) => part.id === partId)?.name ?? NO_PART_LABEL;
              const emailValue = edit?.email ?? member.email;
              const isEmailFormatInvalidValue = isEmailFormatInvalid(emailValue);
              const isEmailDuplicateValue =
                !isEmailFormatInvalidValue && (isEmailDuplicate(member) || conflictIds.has(member.id));
              const emailErrorText = isEmailFormatInvalidValue
                ? '이메일 형식에 맞지 않습니다.'
                : isEmailDuplicateValue
                  ? '이미 등록된 이메일입니다.'
                  : undefined;

              return (
                <Row key={member.id} $editing={isEditing} $divider={index !== pageMembers.length - 1}>
                  {isEditing ? (
                    <NameInput
                      value={edit?.name ?? member.name}
                      aria-label={`${member.name} 이름 수정`}
                      onChange={(event) => changeName(member, event.target.value)}
                    />
                  ) : (
                    <NameCell>{member.name}</NameCell>
                  )}
                  {isEditing ? (
                    <CellInput
                      aria-label={`${member.name} 마지막 활동 기수 수정`}
                      value={generationValue}
                      onChange={(event) => changeGeneration(member, event.target.value, partValue)}
                    />
                  ) : (
                    <Cell>{member.generationNumber ?? '-'}</Cell>
                  )}
                  {isEditing ? (
                    <TextSelect
                      tone="cell"
                      value={partValue}
                      options={[NO_PART_LABEL, ...generationParts.map((part) => part.name)]}
                      onChange={(label) => changePart(member, label, generationParts)}
                      ariaLabel={`${member.name} 파트 수정`}
                    />
                  ) : (
                    <Cell>{member.partName ?? '-'}</Cell>
                  )}
                  {isEditing ? (
                    <EmailFieldColumn>
                      <CellInput
                        type="email"
                        value={emailValue}
                        $invalid={isEmailFormatInvalidValue || isEmailDuplicateValue}
                        aria-label={`${member.name} 이메일 수정`}
                        onChange={(event) => changeEmail(member, event.target.value)}
                      />
                      {emailErrorText && <FieldDescription $status="negative">{emailErrorText}</FieldDescription>}
                    </EmailFieldColumn>
                  ) : (
                    <Cell>{member.email}</Cell>
                  )}
                  {isEditing ? (
                    <TextSelect
                      tone="cell"
                      value={roleValue}
                      options={ROLE_OPTIONS.map((role) => ROLE_LABEL[role])}
                      onChange={(label) => changeRole(member, label)}
                      ariaLabel={`${member.name} 권한 수정`}
                    />
                  ) : (
                    <Cell>{roleValue}</Cell>
                  )}
                  {isEditing && (
                    <Button
                      variant="outlined"
                      color="assistive"
                      size="small"
                      onClick={() => setDeleteTargetId(member.id)}
                    >
                      삭제
                    </Button>
                  )}
                </Row>
              );
            })}
          </Body>
        )}
        {!isLoading && !isError && visibleMembers.length > 0 && (
          <Pagination variant="compact" currentPage={currentPage} totalPage={totalPage} onPageChange={setPage} />
        )}
      </Table>
      {deleteTargetId !== null && (
        <Alert
          size="medium"
          heading="회원을 삭제하시겠습니까?"
          onDimmerClick={() => setDeleteTargetId(null)}
          actions={[
            { label: '취소', variant: 'assistive', onClick: () => setDeleteTargetId(null) },
            { label: '삭제', variant: 'primary', onClick: confirmDelete },
          ]}
        />
      )}
    </Wrapper>
  );
};

export default MemberSection;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 42px;
  width: 100%;
  padding: 0 14px;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
`;

const Title = styled.p`
  margin: 0;
  color: ${Black.b900};
  ${typographyCss(Typography.title3.bold)}
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 12px;
`;

const FilterRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 18px;
  width: 100%;
`;

const SearchField = styled(TextField)`
  max-width: 290px;
`;

const Table = styled.div`
  display: flex;
  flex-direction: column;
  gap: 32px;
`;

const GRID = '90px 130px 118px 354px 80px';
const GRID_EDITING = '90px 130px 118px 255px 80px 51px';

const HeaderRow = styled.div<{ $editing: boolean }>`
  display: grid;
  grid-template-columns: ${(props) => (props.$editing ? GRID_EDITING : GRID)};
  gap: 20px;
  align-items: center;
  width: 100%;
`;

const HeadCell = styled.span`
  color: ${Label.assistive};
  ${typographyCss(Typography.headline1.medium)}
`;

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const Row = styled.div<{ $editing: boolean; $divider: boolean }>`
  display: grid;
  grid-template-columns: ${(props) => (props.$editing ? GRID_EDITING : GRID)};
  gap: 20px;
  align-items: center;
  width: 100%;

  ${(props) =>
    props.$divider &&
    `
    padding-bottom: 20px;
    border-bottom: 1px solid ${Line.normal};
  `}
`;

const Pagination = styled(PaginationNavigation)`
  padding-top: 18px;
`;

const NameCell = styled.div`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: ${Label.strong};
  ${typographyCss(Typography.headline1.bold)}
`;

const Cell = styled.div`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: ${Label.strong};
  ${typographyCss(Typography.headline2.medium)}
`;

const inputBase = css`
  width: 100%;
  min-width: 0;
  padding: 4px 8px;
  border: none;
  outline: none;
  border-radius: 6px;
  background-color: rgba(23, 23, 23, 0.04);
  color: ${Label.strong};

  &::placeholder {
    color: ${Label.assistive};
  }
`;

const NameInput = styled.input`
  ${inputBase}
  ${typographyCss(Typography.headline1.bold)}
`;

const CellInput = styled.input<{ $invalid?: boolean }>`
  ${inputBase}
  ${typographyCss(Typography.headline2.medium)}

  ${(props) =>
    props.$invalid &&
    css`
      box-shadow: inset 0 0 0 1px rgba(255, 0, 0, 0.28);
    `}
`;

const EmailFieldColumn = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 4px;
`;

const TableEmptyState = styled(EmptyState)`
  min-height: 240px;
`;
