import { useEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import PageHeader from '@common/pageHeader/PageHeader';
import LoadingArea from '@common/loading/LoadingArea';
import ListboxSelect from '@common/select/ListboxSelect';
import EmptyState from '@common/emptyState/EmptyState';
import PaginationNavigation from '@common/pagination/PaginationNavigation';
import TextField from '@common/textField/TextField';
import PageScrollbar from '@common/pageScrollbar/PageScrollbar';
import { IcSearch } from '@assets/svg';
import { getBlogList, BlogCategory } from 'src/apis/blog';
import { GENERATIONS_QUERY_KEY, getGenerations } from 'src/apis/account';
import { invertRecord, toGenerationLabel, toGenerationOptions } from '@utils/index';
import { toDateString } from '@utils/date';
import { Label } from '@utils/constant/color';
import { track } from 'src/lib/amplitude';
import useDebouncedValue from 'src/hooks/useDebouncedValue';

import BlogCard from './BlogCard';
import { containerCss, media } from '@utils/constant/breakpoint';

const ALL_OPTION = '전체';

const CATEGORY_LABEL: Record<BlogCategory, string> = {
  ACTIVITY_REVIEW: '활동 후기',
  PROJECT_REVIEW: '프로젝트 회고',
  CAREER: '인턴·취업 후기',
  ETC: '기타',
};
const CATEGORY_OPTIONS = [ALL_OPTION, ...Object.values(CATEGORY_LABEL)];
const CATEGORY_BY_LABEL = invertRecord(CATEGORY_LABEL);
const SEARCH_DEBOUNCE_DELAY = 300;

// react-hooks/purity가 useEffect 안의 Date.now() 호출도 막아서, 계측용 타임스탬프는 밖에서 받는다
const now = () => Date.now();

const BlogListSection = () => {
  const contentRef = useRef<HTMLDivElement>(null);
  const pendingReturnRef = useRef<{ postId: number; clickedAt: number } | null>(null);
  const [generation, setGeneration] = useState(ALL_OPTION);
  const [category, setCategory] = useState(ALL_OPTION);
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const debouncedKeyword = useDebouncedValue(keyword, SEARCH_DEBOUNCE_DELAY);
  const { data: generations } = useQuery({ queryKey: GENERATIONS_QUERY_KEY, queryFn: getGenerations });

  // 블로그는 새 탭으로 열리므로, 원래 탭이 다시 보이는 시점을 "복귀"로 본다
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      const pending = pendingReturnRef.current;
      if (!pending) return;
      pendingReturnRef.current = null;
      track('Blog Return Detected', { post_id: pending.postId, away_duration_ms: now() - pending.clickedAt });
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const handleBlogCardClick = (postId: number, title: string, url: string) => {
    track('Blog Post Clicked', { post_id: postId, post_title: title, url });
    pendingReturnRef.current = { postId, clickedAt: now() };
  };

  const generationOptions = useMemo(
    () => [ALL_OPTION, ...toGenerationOptions((generations ?? []).map((item) => item.number))],
    [generations],
  );

  const blogParams = {
    generationId: generations?.find((item) => toGenerationLabel(item.number) === generation)?.id,
    category: category === ALL_OPTION ? undefined : CATEGORY_BY_LABEL[category],
    keyword: debouncedKeyword.trim() || undefined,
    page,
  };
  const {
    data: blogPage,
    isLoading,
    isError,
    isSuccess,
    isPlaceholderData,
  } = useQuery({
    queryKey: ['blogs', blogParams],
    queryFn: () => getBlogList(blogParams),
    placeholderData: keepPreviousData,
  });
  const posts = blogPage?.content ?? [];
  const totalPage = Math.max(1, blogPage?.totalPages ?? 1);
  if (isSuccess && !isPlaceholderData && page > totalPage) setPage(totalPage);

  return (
    <>
      <Intro title="블로그" subtitle="멋사인들이 직접 쓴 프로젝트·취업 후기" />
      <Wrapper ref={contentRef}>
        <Header>
          <FilterRow>
            <ListboxSelect
              heading="기수 구분"
              value={generation}
              options={generationOptions}
              onChange={(option) => {
                setGeneration(option);
                setPage(1);
              }}
            />
            <ListboxSelect
              heading="내용 구분"
              value={category}
              options={CATEGORY_OPTIONS}
              onChange={(option) => {
                setCategory(option);
                setPage(1);
              }}
            />
            <SearchField
              heading="검색"
              placeholder="제목 또는 작성자명을 입력해 주세요."
              leadingIcon={<IcSearch width={22} height={22} style={{ color: Label.normal }} />}
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value);
                setPage(1);
              }}
            />
          </FilterRow>
        </Header>

        {isLoading ? (
          <LoadingArea minHeight={468} />
        ) : isError && posts.length === 0 ? (
          <EmptyState variant="error" />
        ) : posts.length === 0 ? (
          <EmptyState message="조건에 맞는 블로그 글이 없습니다." />
        ) : (
          <>
            <PostList>
              {posts.map((post) => (
                <BlogCard
                  key={post.id}
                  title={post.title}
                  description={post.summary}
                  badges={[`${post.generationNumber}기`, post.writer, CATEGORY_LABEL[post.category]]}
                  date={toDateString(new Date(post.publishedDate ?? post.createdAt), '/')}
                  url={post.url}
                  thumbnailUrl={post.thumbnailUrl}
                  thumbnailAlt={post.title}
                  onClick={() => handleBlogCardClick(post.id, post.title, post.url)}
                />
              ))}
            </PostList>
            <PaginationRow>
              <PaginationNavigation
                variant="extended"
                currentPage={page}
                totalPage={totalPage}
                onPageChange={setPage}
              />
            </PaginationRow>
          </>
        )}
      </Wrapper>
      <PageScrollbar contentRef={contentRef} />
    </>
  );
};

export default BlogListSection;

const Wrapper = styled.div`
  ${containerCss}
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 46px;
`;

const Header = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 52px;

  ${media.xs} {
    gap: 32px;
  }

  @media (max-width: 600px) {
    gap: 0;
  }
`;

const Intro = styled(PageHeader)`
  ${containerCss}
  gap: 24px;
  padding-bottom: 52px;

  ${media.xs} {
    padding-bottom: 32px;
  }

  @media (max-width: 600px) {
    padding-top: 52px;
    padding-bottom: 52px;
  }
`;

const FilterRow = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
  width: 100%;
`;

const SearchField = styled(TextField)`
  flex: 1 0 0;
  min-width: 0;

  @media (max-width: 600px) {
    display: none;
  }
`;

const PostList = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 22px;

  @media (max-width: 600px) {
    gap: 32px;
  }
`;

const PaginationRow = styled.div`
  display: flex;
  justify-content: center;
  width: 100%;
  padding-top: 4px;
`;
