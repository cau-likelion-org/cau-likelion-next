import Button from '@common/button/Button';
import LoadingArea from '@common/loading/LoadingArea';
import EmptyState from '@common/emptyState/EmptyState';
import PaginationNavigation from '@common/pagination/PaginationNavigation';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import PageScrollbar from '@common/pageScrollbar/PageScrollbar';
import ProjectCard from '@common/card/ProjectCard';
import { IcAdd } from '@assets/svg';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import useToast from 'src/hooks/useToast';
import usePagedItems from 'src/hooks/usePagedItems';
import useSessionToast from 'src/hooks/useSessionToast';
import {
  PROJECT_CATEGORY_LABEL,
  PROJECT_CREATED_FLAG_KEY,
  PROJECT_DELETED_FLAG_KEY,
  PROJECT_UPDATED_FLAG_KEY,
  ProjectListItem,
  ProjectsByGeneration,
  getProjects,
} from 'src/apis/project';
import { toGenerationLabel, toGenerationOptions } from '@utils/index';
import { sortGenerationsDesc } from '@utils/project';
import { isAdminRole } from '@utils/role';
import usePageEngagementTracking from 'src/hooks/usePageEngagementTracking';
import { track, getDeviceType } from 'src/lib/amplitude';
import styled from 'styled-components';
import ListboxSelect from '@common/select/ListboxSelect';
import { containerCss, media } from '@utils/constant/breakpoint';
import useUserProfile from 'src/apis/useUserProfile';

const ALL_OPTION = '전체';

const CATEGORY_OPTIONS = [ALL_OPTION, ...Object.values(PROJECT_CATEGORY_LABEL)];
const INITIAL_VISIBLE_CARD_COUNT = 10;
// 서버 정렬(생성일순)이 화면 정렬(기수 → 시작일 → 이름)과 달라 전체를 받아 나누고, 크기는 서버 기본값(20개)에 맞춘다
const PAGE_SIZE = 20;

const getStartTime = (startDate?: string) => {
  const time = new Date(startDate ?? '').getTime();
  return Number.isNaN(time) ? 0 : time;
};

// react-hooks/purity가 useEffect/useRef 안의 Date.now() 호출도 막아서, 계측용 타임스탬프는 밖에서 받는다
const now = () => Date.now();

interface FlatProject extends ProjectListItem {
  generation: string;
}

const ProjectListSection = ({ staticData }: { staticData: ProjectsByGeneration | null }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const { data, isLoading, isError } = useQuery<ProjectsByGeneration>({
    queryKey: ['projects'],
    queryFn: getProjects,
    initialData: staticData ?? undefined,
  });

  const router = useRouter();
  // 목록↔상세는 같은 페이지 컴포넌트(얕은 라우팅)라서, 상세를 열고 닫아도 하나의 체류시간으로 합산된다
  usePageEngagementTracking({ pagePath: '/project', exitEvent: 'Project Tab Page Exited' });

  const { data: userProfile } = useUserProfile();

  const [selectedGeneration, setSelectedGeneration] = useState(ALL_OPTION);
  const [selectedCategory, setSelectedCategory] = useState(ALL_OPTION);

  const { showToast, toastProps } = useToast();
  useSessionToast(PROJECT_DELETED_FLAG_KEY, () => showToast('positive', '삭제가 완료되었습니다.'));
  useSessionToast(PROJECT_CREATED_FLAG_KEY, () => showToast('positive', '등록이 완료되었습니다.'));
  useSessionToast(PROJECT_UPDATED_FLAG_KEY, () => showToast('positive', '변경사항이 저장되었습니다.'));

  const sortedGroups = useMemo(() => (data ? sortGenerationsDesc(data) : []), [data]);

  const flatProjects: FlatProject[] = useMemo(
    () => sortedGroups.flatMap(([generation, projects]) => projects.map((project) => ({ ...project, generation }))),
    [sortedGroups],
  );

  const generationOptions = useMemo(
    () => [ALL_OPTION, ...toGenerationOptions(sortedGroups.map(([generation]) => generation))],
    [sortedGroups],
  );

  const filteredProjects = flatProjects.filter((project) => {
    const matchGeneration =
      selectedGeneration === ALL_OPTION || toGenerationLabel(project.generation) === selectedGeneration;
    const matchCategory = selectedCategory === ALL_OPTION || project.category === selectedCategory;
    return matchGeneration && matchCategory;
  });

  const sortedProjects = [...filteredProjects].sort(
    (a, b) =>
      Number(b.generation) - Number(a.generation) ||
      getStartTime(b.startDate) - getStartTime(a.startDate) ||
      a.title.localeCompare(b.title, 'ko'),
  );

  const { currentPage, totalPage, pageItems: pageProjects, setPage } = usePagedItems(sortedProjects, PAGE_SIZE);
  const firstCardPosition = (currentPage - 1) * PAGE_SIZE;

  const hasLoadedProjects = flatProjects.length > 0;

  // 초기 화면에 보이는 카드 썸네일이 전부 로드되기까지 걸린 시간을 잰다 (필터가 바뀌어 카드 수가 달라지면 다시 잰다)
  const imageLoadRef = useRef({ loadedCount: 0, totalCount: 0, startedAt: 0, fired: false });
  useEffect(() => {
    imageLoadRef.current = {
      loadedCount: 0,
      totalCount: Math.min(pageProjects.length, INITIAL_VISIBLE_CARD_COUNT),
      startedAt: now(),
      fired: false,
    };
  }, [currentPage, pageProjects.length]);

  const handleThumbnailLoad = () => {
    const state = imageLoadRef.current;
    state.loadedCount += 1;
    if (state.fired || state.totalCount === 0 || state.loadedCount < state.totalCount) return;
    state.fired = true;
    track('Image Load Completed', {
      page_path: '/project',
      load_duration_ms: now() - state.startedAt,
      image_count: state.totalCount,
      device_type: getDeviceType(),
    });
  };

  const handleCardClick = (project: FlatProject, position: number) => {
    track('Project Card Clicked', {
      item_id: project.id,
      item_title: project.title,
      card_position: firstCardPosition + position,
      referrer_path: router.asPath,
    });
  };

  return (
    <>
      <Wrapper ref={contentRef}>
        <ToastWrapper>
          <Toast {...toastProps} />
        </ToastWrapper>
        <FilterRow>
          <FilterGroup>
            <ListboxSelect
              heading="기수 구분"
              options={generationOptions}
              value={selectedGeneration}
              onChange={(option) => {
                setSelectedGeneration(option);
                setPage(1);
              }}
            />
            <ListboxSelect
              heading="프로젝트 구분"
              options={CATEGORY_OPTIONS}
              value={selectedCategory}
              onChange={(option) => {
                setSelectedCategory(option);
                setPage(1);
              }}
            />
          </FilterGroup>
          {userProfile && isAdminRole(userProfile.role) && (
            <AddButtonWrapper>
              <Button
                variant="solid"
                color="primary"
                size="large"
                trailingIcon={<IcAdd width={20} height={20} />}
                onClick={() => router.push('/project/upload')}
              >
                프로젝트 추가
              </Button>
            </AddButtonWrapper>
          )}
        </FilterRow>
        {isLoading ? (
          <LoadingArea minHeight={468} />
        ) : isError && !hasLoadedProjects ? (
          <EmptyState variant="error" />
        ) : sortedProjects.length === 0 ? (
          <EmptyState message="조건에 맞는 프로젝트가 없습니다." />
        ) : (
          <>
            <CardGrid>
              {pageProjects.map((project, index) => (
                <ProjectCard
                  key={project.id}
                  {...project}
                  shallow
                  thumbnailPriority={index < INITIAL_VISIBLE_CARD_COUNT}
                  onClick={() => handleCardClick(project, index)}
                  onThumbnailLoad={index < INITIAL_VISIBLE_CARD_COUNT ? handleThumbnailLoad : undefined}
                />
              ))}
            </CardGrid>
            <PaginationRow>
              <PaginationNavigation
                variant="extended"
                currentPage={currentPage}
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

export default ProjectListSection;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 46px;
  ${containerCss}
`;

const FilterRow = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  width: 100%;
`;

const FilterGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;

  @media (max-width: 600px) {
    width: 100%;
  }
`;

const AddButtonWrapper = styled.div`
  ${media.mobileDevice} {
    display: none;
  }
`;

const PaginationRow = styled.div`
  display: flex;
  justify-content: center;
  width: 100%;
  padding-top: 4px;
`;

const CardGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 40px 20px;
  width: 100%;

  ${media.xs} {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }

  ${media.md} {
    grid-template-columns: repeat(4, 1fr);
  }

  ${media.xl} {
    grid-template-columns: repeat(5, 1fr);
  }
`;
