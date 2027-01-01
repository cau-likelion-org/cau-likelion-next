import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { keepPreviousData, useMutation, useQueries, useQuery } from '@tanstack/react-query';
import styled from 'styled-components';

import Button from '@common/button/Button';
import EmptyState from '@common/emptyState/EmptyState';
import LoadingArea from '@common/loading/LoadingArea';
import PaginationNavigation from '@common/pagination/PaginationNavigation';
import HorizontalScrollArea from '@common/scrollArea/HorizontalScrollArea';
import TextField from '@common/textField/TextField';
import TextSelect from '@common/select/TextSelect';
import ListboxSelect from '@common/select/ListboxSelect';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import {
  APPLICANTS_QUERY_KEY,
  ApplicantResultFilter,
  ApplicantSummaryResponse,
  ApplicantSubmitStatus,
  ROUNDS_QUERY_KEY,
  ROUND_PARTS_QUERY_KEY,
  exportApplicants,
  getApplicantPage,
  getRoundParts,
  getRounds,
} from 'src/apis/recruitmentAdmin';
import useDebouncedValue from 'src/hooks/useDebouncedValue';
import useToast from 'src/hooks/useToast';
import useTokenStore from 'src/store/useTokenStore';
import { IcDownload, IcSearch } from '@assets/svg';
import { comparePartNames } from '@utils/index';
import { downloadBlob } from '@utils/csv';
import { toKstDateString } from '@utils/date';
import { formatPhoneNumber } from '@utils/validation';
import { Black, Label, Line } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

import { ALL, RESULT_FILTER_LABEL, SUBMIT_STATUS_LABEL, toApplicationResultLabel } from '../applicantStatus';
import StatCounts from '../StatCounts';

const SEARCH_DEBOUNCE_DELAY = 300;

const SUBMISSION_STATUS_OPTIONS = [ALL, ...Object.values(SUBMIT_STATUS_LABEL)];
const RESULT_OPTIONS = [ALL, ...Object.values(RESULT_FILTER_LABEL)];

const COLUMNS = [
  { title: '이름', width: 90 },
  { title: '학번', width: 120 },
  { title: '학과', width: 120 },
  { title: '파트', width: 120 },
  { title: '이메일', width: 160 },
  { title: '전화번호', width: 150 },
  { title: '제출 상태', width: 80 },
  { title: '서류', width: 80 },
  { title: '면접', width: 80 },
];

const EMAIL_COLUMN = COLUMNS.findIndex(({ title }) => title === '이메일');

const findKey = <Key extends string>(labels: Record<Key, string>, label: string) =>
  (Object.keys(labels) as Key[]).find((key) => labels[key] === label);

const toRoundLabel = (name: string) => `${name} 모집`;

const ApplicantListSection = () => {
  const router = useRouter();
  const tokenState = useTokenStore((state) => state.token);
  const { showToast, toastProps } = useToast();

  const roundPartsQuery = useQuery({
    queryKey: ROUND_PARTS_QUERY_KEY,
    queryFn: () => getRoundParts(tokenState),
  });
  const roundsQuery = useQuery({ queryKey: ROUNDS_QUERY_KEY, queryFn: () => getRounds(tokenState) });
  const rounds = roundsQuery.data ?? [];
  // 회차 목록은 최근에 만든 회차가 먼저 온다
  const currentRoundId = roundPartsQuery.data?.roundId ?? rounds[0]?.id;
  // 다음 기수 준비 중에도 지난 기수 지원자를 볼 수 있게, 지원자가 남아 있는 회차만 고를 수 있다
  const roundOptions = rounds.filter((round) => round.hasApplicantData || round.id === currentRoundId);
  // 상세에 다녀와도 보던 회차가 유지되도록 주소에 둔다
  const selectedRoundId = Number(router.query.roundId) || currentRoundId;
  const selectedRound = rounds.find((round) => round.id === selectedRoundId);
  const pastRoundId = selectedRoundId !== currentRoundId ? selectedRoundId : undefined;

  const pastRoundPartsQuery = useQuery({
    queryKey: [...ROUND_PARTS_QUERY_KEY, pastRoundId],
    queryFn: () => getRoundParts(tokenState, pastRoundId),
    enabled: pastRoundId !== undefined,
  });
  const partsQuery = pastRoundId ? pastRoundPartsQuery : roundPartsQuery;
  const parts = (partsQuery.data?.parts ?? [])
    .flatMap(({ partName, roundPartId }) => (roundPartId === null ? [] : [{ partName, roundPartId }]))
    .sort((a, b) => comparePartNames(a.partName, b.partName));

  const [statusFilter, setStatusFilter] = useState(ALL);
  const [partFilter, setPartFilter] = useState(ALL);
  const [resultFilter, setResultFilter] = useState(ALL);
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const debouncedKeyword = useDebouncedValue(keyword, SEARCH_DEBOUNCE_DELAY);
  const withPageReset = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };

  const selectedPart = parts.find((part) => part.partName === partFilter);
  const isPartMissing = partFilter !== ALL && !selectedPart;
  const filterParams = {
    roundId: pastRoundId,
    submitStatus: findKey<ApplicantSubmitStatus>(SUBMIT_STATUS_LABEL, statusFilter),
    roundPartId: selectedPart?.roundPartId,
    result: findKey<ApplicantResultFilter>(RESULT_FILTER_LABEL, resultFilter),
    keyword: debouncedKeyword.trim() || undefined,
  };
  const listQuery = useQuery({
    queryKey: [...APPLICANTS_QUERY_KEY, 'page', { ...filterParams, page }],
    queryFn: () =>
      getApplicantPage(
        { ...filterParams, submitStatus: filterParams.submitStatus && [filterParams.submitStatus], page },
        tokenState,
      ),
    placeholderData: keepPreviousData,
    enabled: !isPartMissing,
  });
  const countQueries = useQueries({
    queries: [undefined, ...parts.map((part) => part.roundPartId)].map((roundPartId) => {
      const params = { roundId: pastRoundId, roundPartId, page: 1, size: 1 };
      return {
        queryKey: [...APPLICANTS_QUERY_KEY, 'count', params],
        queryFn: () => getApplicantPage(params, tokenState).then((data) => data.totalElements),
      };
    }),
  });
  const [totalCount = 0, ...partCounts] = countQueries.map((query) => query.data);

  const pageItems = listQuery.data?.content ?? [];
  const totalPage = Math.max(1, listQuery.data?.totalPages ?? 1);
  if (listQuery.isSuccess && !listQuery.isPlaceholderData && page > totalPage) setPage(totalPage);

  const [emailWidth, setEmailWidth] = useState(COLUMNS[EMAIL_COLUMN].width);
  const emailSizerRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = emailSizerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setEmailWidth(Math.max(COLUMNS[EMAIL_COLUMN].width, Math.ceil(element.getBoundingClientRect().width))),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const columns = COLUMNS.map((column, index) => (index === EMAIL_COLUMN ? { ...column, width: emailWidth } : column));

  const changeRound = (label: string) => {
    const round = roundOptions.find((item) => toRoundLabel(item.name) === label);
    if (round) router.replace({ query: { ...router.query, roundId: round.id } }, undefined, { shallow: true });
  };

  // 서버 파일명은 CORS로 읽을 수 없어 같은 형식으로 직접 붙인다
  const exportMutation = useMutation({
    mutationFn: () => exportApplicants(filterParams, tokenState),
    onSuccess: (blob) =>
      downloadBlob(`${selectedRound?.name ?? ''}_지원서_${toKstDateString(new Date()).replace(/-/g, '')}.csv`, blob),
    onError: () => showToast('negative', 'CSV 다운로드에 실패했습니다.\n다시 시도해 주세요.'),
  });

  return (
    <Wrapper>
      <TitleRow>
        <Title>지원자 목록</Title>
        <Button
          size="small"
          color="assistive"
          trailingIcon={<IcDownload width={16} height={16} />}
          disabled={isPartMissing || !listQuery.data?.totalElements}
          loading={exportMutation.isPending}
          onClick={() => exportMutation.mutate()}
        >
          CSV 다운로드
        </Button>
      </TitleRow>
      <Body>
        <SummaryRow>
          <SummaryTitle>
            <SummaryHeading>전체 지원자</SummaryHeading>
            {selectedRound &&
              (roundOptions.length > 1 ? (
                <TextSelect
                  ariaLabel="모집 기수"
                  options={roundOptions.map((round) => toRoundLabel(round.name))}
                  value={toRoundLabel(selectedRound.name)}
                  onChange={changeRound}
                />
              ) : (
                <RoundLabel>{toRoundLabel(selectedRound.name)}</RoundLabel>
              ))}
          </SummaryTitle>
          <StatCounts
            items={[
              ...parts.map((part, index) => ({ label: part.partName, count: partCounts[index] ?? 0 })),
              { label: '총', count: totalCount, tone: 'strong' as const },
            ]}
          />
        </SummaryRow>
        <Content>
          <Filters>
            <FilterSelect
              heading="제출 상태"
              options={SUBMISSION_STATUS_OPTIONS}
              value={statusFilter}
              onChange={withPageReset(setStatusFilter)}
            />
            <FilterSelect
              heading="파트 구분"
              options={[ALL, ...parts.map((part) => part.partName)]}
              value={partFilter}
              onChange={withPageReset(setPartFilter)}
            />
            <FilterSelect
              heading="결과"
              options={RESULT_OPTIONS}
              value={resultFilter}
              onChange={withPageReset(setResultFilter)}
            />
            <SearchField
              heading="이름/학번 검색"
              placeholder="텍스트를 입력해 주세요."
              leadingIcon={<IcSearch width={22} height={22} />}
              value={keyword}
              onChange={(event) => withPageReset(setKeyword)(event.target.value)}
            />
          </Filters>
          {(isPartMissing ? partsQuery.isPending : listQuery.isPending) ? (
            <LoadingArea minHeight={300} />
          ) : isPartMissing ? (
            <Empty message="검색 결과가 없습니다." />
          ) : listQuery.isError ? (
            <Empty variant="error" />
          ) : pageItems.length === 0 ? (
            <Empty message={totalCount === 0 ? '아직 지원자가 없습니다.' : '검색 결과가 없습니다.'} />
          ) : (
            <TableArea>
              <HorizontalScrollArea>
                <Table role="table" aria-label="지원자 목록">
                  <HeaderRow role="row">
                    {columns.map(({ title, width }) => (
                      <HeaderCell key={title} role="columnheader" $width={width}>
                        {title}
                      </HeaderCell>
                    ))}
                  </HeaderRow>
                  <Rows>
                    {pageItems.map((applicant) => (
                      <BodyRow key={applicant.applicantId} role="row">
                        <NameCell role="cell" $width={columns[0].width}>
                          <RowLink
                            href={{
                              pathname: `/mypage/recruit/applicants/${applicant.applicantId}`,
                              query: pastRoundId ? { roundId: pastRoundId } : undefined,
                            }}
                          >
                            {applicant.name}
                          </RowLink>
                        </NameCell>
                        <Cell value={applicant.studentNumber} width={columns[1].width} />
                        <Cell value={applicant.department} width={columns[2].width} />
                        <Cell value={applicant.part} width={columns[3].width} />
                        <Cell value={applicant.email} width={columns[4].width} />
                        <Cell value={formatPhoneNumber(applicant.phone)} width={columns[5].width} />
                        <Cell value={SUBMIT_STATUS_LABEL[applicant.submitStatus]} width={columns[6].width} />
                        <Cell value={toApplicationResultLabel(applicant.documentResult)} width={columns[7].width} />
                        <Cell value={toApplicationResultLabel(applicant.finalResult)} width={columns[8].width} />
                      </BodyRow>
                    ))}
                  </Rows>
                </Table>
              </HorizontalScrollArea>
              <Pagination currentPage={page} totalPage={totalPage} onPageChange={setPage} />
            </TableArea>
          )}
        </Content>
      </Body>
      <EmailSizer ref={emailSizerRef} aria-hidden>
        {pageItems.map((applicant) => (
          <span key={applicant.applicantId}>{applicant.email}</span>
        ))}
      </EmailSizer>
      <ToastWrapper>
        <Toast {...toastProps} />
      </ToastWrapper>
    </Wrapper>
  );
};

export default ApplicantListSection;

const Cell = ({ value, width }: { value?: string | null; width: number }) => (
  <BodyCell role="cell" $width={width} $empty={!value}>
    {value || '-'}
  </BodyCell>
);

const Wrapper = styled.section`
  display: flex;
  flex-direction: column;
  gap: 32px;
  width: 100%;
`;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Title = styled.h2`
  margin: 0;
  color: ${Label.normal};
  ${typographyCss(Typography.heading2.bold)}
`;

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: 42px;
  padding: 0 14px;
`;

const SummaryRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
`;

const SummaryTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 24px;
`;

const SummaryHeading = styled.h3`
  margin: 0;
  color: ${Black.b900};
  ${typographyCss(Typography.title3.bold)}
`;

const RoundLabel = styled.span`
  padding: 4px 0;
  color: ${Label.strong};
  white-space: nowrap;
  ${typographyCss(Typography.headline2.medium)}
`;

const Content = styled.div`
  display: flex;
  flex-direction: column;
  gap: 42px;
  padding: 0 14px;
`;

const Filters = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 18px;
`;

const FilterSelect = styled(ListboxSelect)`
  flex-shrink: 0;
  width: 160px;
`;

const SearchField = styled(TextField)`
  flex: 1 0 0;
  min-width: 0;
`;

const Empty = styled(EmptyState)`
  padding: 80px 0;
`;

const TableArea = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

const Table = styled.div`
  display: flex;
  flex-direction: column;
  gap: 32px;
`;

const HeaderRow = styled.div`
  display: flex;
  gap: 20px;
`;

const HeaderCell = styled.span<{ $width: number }>`
  flex-shrink: 0;
  width: ${(props) => props.$width}px;
  color: ${Label.assistive};
  ${typographyCss(Typography.headline1.medium)}
`;

const Rows = styled.div`
  display: flex;
  flex-direction: column;
`;

const BodyRow = styled.div`
  position: relative;
  display: flex;
  gap: 20px;
  padding: 20px 0;
  border-radius: 6px;

  &:first-child {
    padding-top: 0;
  }

  &:last-child {
    padding-bottom: 0;
  }

  & + & {
    box-shadow: inset 0 1px 0 ${Line.normal};
  }
`;

const BodyCell = styled.span<{ $width: number; $empty?: boolean }>`
  flex-shrink: 0;
  width: ${(props) => props.$width}px;
  padding: 4px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: ${(props) => (props.$empty ? Label.assistive : Label.strong)};
  ${typographyCss(Typography.headline2.medium)}
`;

const EmailSizer = styled.span`
  position: absolute;
  display: flex;
  flex-direction: column;
  height: 0;
  overflow: hidden;
  visibility: hidden;
  white-space: nowrap;
  ${typographyCss(Typography.headline2.medium)}
`;

const NameCell = styled(BodyCell)`
  ${typographyCss(Typography.headline1.bold)}
`;

// 이름만 링크로 두고 누르는 영역을 행 전체로 넓혀, 행 어디를 눌러도 상세로 이동한다
const RowLink = styled(Link)`
  color: inherit;
  text-decoration: none;
  outline: none;

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 6px;
  }

  &:focus-visible::after {
    outline: auto;
  }
`;

const Pagination = styled(PaginationNavigation)`
  padding-top: 26px;
`;
