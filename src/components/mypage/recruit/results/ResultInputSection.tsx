import { forwardRef, useState } from 'react';
import styled from 'styled-components';
import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';

import Button from '@common/button/Button';
import Checkbox from '@common/checkbox/Checkbox';
import EmptyState from '@common/emptyState/EmptyState';
import LoadingArea from '@common/loading/LoadingArea';
import PaginationNavigation from '@common/pagination/PaginationNavigation';
import TextSelect from '@common/select/TextSelect';
import TextField from '@common/textField/TextField';
import ListboxSelect from '@common/select/ListboxSelect';
import { IcSearch } from '@assets/svg';
import {
  ApplicantResultQuery,
  ApplicantSubmitStatus,
  ApplicationResult,
  ResultStage,
  RoundPartHeadCount,
  getApplicantPage,
} from 'src/apis/recruitmentAdmin';
import useTokenStore from 'src/store/useTokenStore';
import useDebouncedValue from 'src/hooks/useDebouncedValue';
import { Label, Line } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';
import { comparePartNames } from '@utils/index';

import { APPLICATION_RESULT_LABEL, SUBMIT_STATUS_LABEL } from '../applicantStatus';
import ResultSection, { BorderBox, GrayBox, Inset } from './ResultSection';
import { InterviewInfo, RESULT_QUERY_KEY, ResultApplicant, toResultApplicant } from './resultData';
import { formatDate } from '@utils/date';
import { ALL } from '../useApplicantFilter';

const UNSET = '미입력';
const SEARCH_DEBOUNCE_DELAY = 300;
const RESULTS: ApplicationResult[] = ['PASS', 'FAIL'];
const SUBMITTED: ApplicantSubmitStatus[] = ['SUBMITTED', 'LATE_SUBMITTED'];
const RESULT_QUERY: Record<ResultStage, Record<ApplicationResult | 'UNSET', ApplicantResultQuery>> = {
  DOCUMENT: { PASS: 'DOCUMENT_PASS', FAIL: 'DOCUMENT_FAIL', UNSET: 'DOCUMENT_NOT_ENTERED' },
  FINAL: { PASS: 'FINAL_PASS', FAIL: 'FINAL_FAIL', UNSET: 'FINAL_NOT_ENTERED' },
};
const toResult = (label: string) => RESULTS.find((result) => APPLICATION_RESULT_LABEL[result] === label);

export interface ResultInputSectionProps {
  title: string;
  stage: ResultStage;
  parts: RoundPartHeadCount[];
  interviews: Record<number, InterviewInfo>;
  pending: Record<number, ApplicationResult>;
  selected: ReadonlyMap<number, ResultApplicant>;
  saving: boolean;
  onPendingChange: (pending: Record<number, ApplicationResult>) => void;
  onSelectedChange: (selected: ReadonlyMap<number, ResultApplicant>) => void;
  onSave: () => void;
}

export const getSavedResult = (stage: ResultStage, applicant: ResultApplicant) =>
  stage === 'DOCUMENT' ? applicant.documentResult : applicant.interviewResult;

const ResultInputSection = forwardRef<HTMLElement, ResultInputSectionProps>(function ResultInputSection(
  { title, stage, parts, interviews, pending, selected, saving, onPendingChange, onSelectedChange, onSave },
  ref,
) {
  const tokenState = useTokenStore((state) => state.token);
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

  const partNames = parts.map((part) => part.partName).sort(comparePartNames);
  const resultKey = resultFilter === UNSET ? 'UNSET' : toResult(resultFilter);
  const filterParams = {
    submitStatus:
      stage === 'DOCUMENT' && statusFilter !== ALL
        ? SUBMITTED.filter((status) => SUBMIT_STATUS_LABEL[status] === statusFilter)
        : SUBMITTED,
    roundPartId: parts.find((part) => part.partName === partFilter)?.roundPartId ?? undefined,
    result: resultKey ? RESULT_QUERY[stage][resultKey] : stage === 'FINAL' ? 'DOCUMENT_PASS' : undefined,
    keyword: debouncedKeyword.trim() || undefined,
  };

  const listQuery = useQuery({
    queryKey: [...RESULT_QUERY_KEY, 'applicants', { ...filterParams, page }],
    queryFn: () => getApplicantPage({ ...filterParams, page }, tokenState),
    placeholderData: keepPreviousData,
  });
  const countQueries = useQueries({
    queries: (['PASS', 'FAIL', 'UNSET'] as const).map((key) => {
      const params = { submitStatus: SUBMITTED, result: RESULT_QUERY[stage][key], page: 1, size: 1 };
      return {
        queryKey: [...RESULT_QUERY_KEY, 'applicantCount', params],
        queryFn: () => getApplicantPage(params, tokenState).then((data) => data.totalElements),
      };
    }),
  });
  const [passCount = 0, failCount = 0, unsetCount = 0] = countQueries.map((query) => query.data);

  const pageItems = (listQuery.data?.content ?? []).flatMap((applicant) => toResultApplicant(applicant));
  const totalPage = Math.max(1, listQuery.data?.totalPages ?? 1);
  if (page > totalPage) setPage(totalPage);

  const currentResult = (applicant: ResultApplicant) => pending[applicant.id] ?? getSavedResult(stage, applicant);

  const setResults = (applicants: ResultApplicant[], result: ApplicationResult) => {
    const next = { ...pending };
    applicants.forEach((applicant) => {
      if (getSavedResult(stage, applicant) === result) delete next[applicant.id];
      else next[applicant.id] = result;
    });
    onPendingChange(next);
  };

  const toggleSelected = (applicant: ResultApplicant, checked: boolean) => {
    const next = new Map(selected);
    if (checked) next.set(applicant.id, applicant);
    else next.delete(applicant.id);
    onSelectedChange(next);
  };

  const applyBulk = (result: ApplicationResult) => {
    setResults([...selected.values()], result);
    onSelectedChange(new Map());
  };

  const counts = [
    { label: APPLICATION_RESULT_LABEL.PASS, count: passCount },
    { label: APPLICATION_RESULT_LABEL.FAIL, count: failCount },
    { label: UNSET, count: unsetCount, tone: unsetCount > 0 ? ('accent' as const) : ('normal' as const) },
  ];
  const totalCount = passCount + failCount + unsetCount;

  return (
    <ResultSection
      ref={ref}
      title={title}
      counts={counts}
      saveDisabled={Object.keys(pending).length === 0}
      saving={saving}
      onSave={onSave}
    >
      {stage === 'DOCUMENT' && (
        <BorderBox>
          <NoticeTitle>미제출자는 결과 입력 대상에서 제외됩니다</NoticeTitle>
          <NoticeText>면접 전형 탭에는 서류 합격자만 표시되며 서류 결과 공개 후 입력할 수 있습니다.</NoticeText>
        </BorderBox>
      )}
      <Inset>
        <Filters>
          {stage === 'DOCUMENT' && (
            <FilterSelect
              heading="제출 상태"
              options={[ALL, SUBMIT_STATUS_LABEL.SUBMITTED, SUBMIT_STATUS_LABEL.LATE_SUBMITTED]}
              value={statusFilter}
              onChange={withPageReset(setStatusFilter)}
            />
          )}
          <FilterSelect
            heading="파트 구분"
            options={[ALL, ...partNames]}
            value={partFilter}
            onChange={withPageReset(setPartFilter)}
          />
          <FilterSelect
            heading="결과"
            options={[ALL, ...RESULTS.map((result) => APPLICATION_RESULT_LABEL[result]), UNSET]}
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
        <GrayBox>
          <BulkLabel>일괄변경</BulkLabel>
          <BulkCount>선택 {selected.size}명</BulkCount>
          <Button size="small" disabled={selected.size === 0} onClick={() => applyBulk('PASS')}>
            합격
          </Button>
          <Button size="small" color="assistive" disabled={selected.size === 0} onClick={() => applyBulk('FAIL')}>
            불합격
          </Button>
        </GrayBox>
        {listQuery.isPending ? (
          <LoadingArea minHeight={300} />
        ) : listQuery.isError ? (
          <Empty variant="error" />
        ) : pageItems.length === 0 ? (
          <Empty message={totalCount === 0 ? '결과를 입력할 지원자가 없습니다.' : '검색 결과가 없습니다.'} />
        ) : (
          <TableArea>
            <Table role="table" aria-label={title}>
              <Row role="row">
                <HeaderCell role="columnheader" $width={68}>
                  선택
                </HeaderCell>
                <HeaderCell role="columnheader" $width={90}>
                  이름
                </HeaderCell>
                <HeaderCell role="columnheader" $width={120}>
                  학번
                </HeaderCell>
                <HeaderCell role="columnheader" $width={120}>
                  파트
                </HeaderCell>
                {stage === 'DOCUMENT' ? (
                  <HeaderCell role="columnheader" $width={80}>
                    제출 상태
                  </HeaderCell>
                ) : (
                  <HeaderCell role="columnheader" $width={186}>
                    면접 일시
                  </HeaderCell>
                )}
                <HeaderCell role="columnheader" $width={80}>
                  {stage === 'DOCUMENT' ? '서류 결과' : '면접 결과'}
                </HeaderCell>
              </Row>
              <Rows>
                {pageItems.map((applicant) => {
                  const result = currentResult(applicant);
                  const interview = interviews[applicant.id];
                  const options = RESULTS.map((item) => APPLICATION_RESULT_LABEL[item]);
                  return (
                    <BodyRow key={applicant.id} role="row">
                      <CheckCell role="cell">
                        <Checkbox
                          ariaLabel={`${applicant.name} 선택`}
                          checked={selected.has(applicant.id)}
                          onChange={(checked) => toggleSelected(applicant, checked)}
                        />
                      </CheckCell>
                      <NameCell role="cell" $width={90}>
                        {applicant.name}
                      </NameCell>
                      <BodyCell role="cell" $width={120}>
                        {applicant.studentId}
                      </BodyCell>
                      <BodyCell role="cell" $width={120}>
                        {applicant.part}
                      </BodyCell>
                      {stage === 'DOCUMENT' ? (
                        <BodyCell role="cell" $width={80}>
                          {SUBMIT_STATUS_LABEL[applicant.submitStatus]}
                        </BodyCell>
                      ) : (
                        <BodyCell role="cell" $width={186}>
                          {interview ? `${formatDate(interview.date)} ${interview.time}` : '-'}
                        </BodyCell>
                      )}
                      <ResultCell role="cell">
                        <TextSelect
                          tone="cell"
                          ariaLabel={`${applicant.name} 결과`}
                          placeholder="선택"
                          options={options}
                          value={result ? APPLICATION_RESULT_LABEL[result] : ''}
                          onChange={(label) => {
                            const next = toResult(label);
                            if (next) setResults([applicant], next);
                          }}
                        />
                      </ResultCell>
                    </BodyRow>
                  );
                })}
              </Rows>
            </Table>
            <Pagination currentPage={page} totalPage={totalPage} onPageChange={setPage} />
          </TableArea>
        )}
      </Inset>
    </ResultSection>
  );
});

export default ResultInputSection;

const NoticeTitle = styled.p`
  margin: 0;
  color: ${Label.strong};
  ${typographyCss(Typography.headline1.bold)}
`;

const NoticeText = styled.p`
  margin: 0;
  color: ${Label.alternative};
  ${typographyCss(Typography.body1Normal.medium)}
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

const BulkLabel = styled.span`
  color: ${Label.alternative};
  ${typographyCss(Typography.body1Normal.regular)}
`;

const BulkCount = styled.span`
  flex: 1 0 0;
  color: ${Label.strong};
  ${typographyCss(Typography.body1Normal.medium)}
`;

const Empty = styled(EmptyState)`
  padding: 60px 0;
`;

const TableArea = styled.div`
  display: flex;
  flex-direction: column;
  gap: 32px;
`;

const Table = styled.div`
  display: flex;
  flex-direction: column;
  gap: 32px;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 32px;
`;

const Rows = styled.div`
  display: flex;
  flex-direction: column;
`;

const BodyRow = styled(Row)`
  padding: 20px 0;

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

const HeaderCell = styled.span<{ $width: number }>`
  flex-shrink: 0;
  width: ${(props) => props.$width}px;
  color: ${Label.assistive};
  ${typographyCss(Typography.headline1.medium)}
`;

const BodyCell = styled.span<{ $width: number }>`
  flex-shrink: 0;
  width: ${(props) => props.$width}px;
  padding: 4px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: ${Label.strong};
  ${typographyCss(Typography.headline2.medium)}
`;

const NameCell = styled(BodyCell)`
  ${typographyCss(Typography.headline1.bold)}
`;

const CheckCell = styled.span`
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  width: 68px;
`;

const ResultCell = styled.span`
  flex-shrink: 0;
  width: 80px;
`;

const Pagination = styled(PaginationNavigation)`
  padding: 9px 0;
`;
