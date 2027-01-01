import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import styled from 'styled-components';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import Button from '@common/button/Button';
import LoadingArea from '@common/loading/LoadingArea';
import ListboxSelect from '@common/select/ListboxSelect';
import Card from '@common/card/Card';
import ContentBadge from '@common/badge/ContentBadge';
import EmptyState from '@common/emptyState/EmptyState';
import PaginationNavigation from '@common/pagination/PaginationNavigation';
import Tab from '@common/tab/Tab';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import PageScrollbar from '@common/pageScrollbar/PageScrollbar';
import { IcAdd } from '@assets/svg';
import PageHeader from '@common/pageHeader/PageHeader';
import usePageEngagementTracking from 'src/hooks/usePageEngagementTracking';
import useToast from 'src/hooks/useToast';
import { GENERATIONS_QUERY_KEY, getGenerations } from 'src/apis/account';
import { invertRecord, toGenerationOptions } from '@utils/index';
import { COMMON_PART_NAME } from '@utils/constant';
import { Label } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';
import { formatDate } from '@utils/date';
import { isAdminRole } from '@utils/role';
import { getSessionList, getSession } from 'src/apis/session';
import { getHistoryList, getHistory } from 'src/apis/history';
import { getGalleryProjectList, getGalleryProject, GALLERY_PROJECT_CATEGORY_LABEL } from 'src/apis/gallery';
import { track as trackEvent, getDeviceType } from 'src/lib/amplitude';

import { containerCss, media } from '@utils/constant/breakpoint';
import useUserProfile from 'src/apis/useUserProfile';

// 모달 9종은 열렸을 때만 렌더되므로, 갤러리 페이지 첫 로드 번들에서 빼고 여는 시점에 받는다
const HistoryDetailModal = dynamic(() => import('./history/HistoryDetailModal'), { ssr: false });
const HistoryEditModal = dynamic(() => import('./history/HistoryEditModal'), { ssr: false });
const HistoryUploadModal = dynamic(() => import('./history/HistoryUploadModal'), { ssr: false });
const ProjectDetailModal = dynamic(() => import('./project/ProjectDetailModal'), { ssr: false });
const ProjectEditModal = dynamic(() => import('./project/ProjectEditModal'), { ssr: false });
const ProjectUploadModal = dynamic(() => import('./project/ProjectUploadModal'), { ssr: false });
const SessionDetailModal = dynamic(() => import('./session/SessionDetailModal'), { ssr: false });
const SessionEditModal = dynamic(() => import('./session/SessionEditModal'), { ssr: false });
const SessionUploadModal = dynamic(() => import('./session/SessionUploadModal'), { ssr: false });

type GalleryTabKey = 'session' | 'project' | 'history';

const isGalleryTabKey = (value: unknown): value is GalleryTabKey =>
  value === 'session' || value === 'project' || value === 'history';

const UPLOAD_MODAL_BY_TAB: Record<GalleryTabKey, typeof SessionUploadModal> = {
  session: SessionUploadModal,
  project: ProjectUploadModal,
  history: HistoryUploadModal,
};

const TABS: { key: GalleryTabKey; label: string }[] = [
  { key: 'session', label: '세션' },
  { key: 'project', label: '프로젝트' },
  { key: 'history', label: '추억' },
];

const ADD_BUTTON_LABEL: Record<GalleryTabKey, string> = {
  session: '세션 추가',
  project: '프로젝트 추가',
  history: '추억 추가',
};

const LIST_QUERY_KEY_BY_TAB: Record<GalleryTabKey, string> = {
  session: 'gallerySessions',
  project: 'galleryProjects',
  history: 'galleryHistories',
};

const PROJECT_CATEGORY_FILTER_OPTIONS = ['전체', ...Object.values(GALLERY_PROJECT_CATEGORY_LABEL)];
const ALL_OPTION = '전체';
const PROJECT_CATEGORY_BY_LABEL = invertRecord(GALLERY_PROJECT_CATEGORY_LABEL);
// CardGrid 최대 컬럼 수(xl 5열) 기준 2줄 정도 — 전체 목록 대신 "초기 화면에 보일 만한" 카드 수 근사치.
// next/image가 기본적으로 화면 밖 썸네일은 지연 로드하므로, 전체 개수를 완료 기준으로 쓰면
// 스크롤해서 다 보기 전까진 이벤트가 안 찍히거나 아예 안 찍힌다
const INITIAL_VISIBLE_CARD_COUNT = 10;

const toDisplayDate = (isoDate: string | undefined) => formatDate(isoDate ?? '');
const toPeriodDisplay = (startDate: string, endDate: string | null) =>
  `${toDisplayDate(startDate)}${endDate && endDate !== startDate ? `-${toDisplayDate(endDate)}` : ''}`;
// react-hooks/purity가 컴포넌트 스코프 안의 Date.now() 호출을 useEffect 안이어도 막아서, 계측용 타임스탬프는 밖에서 받는다
const now = () => Date.now();

const GalleryListSection = () => {
  const router = useRouter();
  const contentRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<GalleryTabKey>('session');
  const [generation, setGeneration] = useState(ALL_OPTION);
  const [track, setTrack] = useState(ALL_OPTION);
  const [projectCategory, setProjectCategory] = useState(ALL_OPTION);
  const [page, setPage] = useState(1);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const { showToast, toastProps } = useToast();
  const queryClient = useQueryClient();

  const queryTab = router.isReady && isGalleryTabKey(router.query.tab) ? router.query.tab : null;
  const [syncedQueryTab, setSyncedQueryTab] = useState<GalleryTabKey | null>(null);
  if (queryTab !== null && queryTab !== syncedQueryTab) {
    setSyncedQueryTab(queryTab);
    setActiveTab(queryTab);
  }

  const { data: userProfile } = useUserProfile();
  // 프로젝트/갤러리 게시물 생성·수정·삭제는 운영진 이상만 가능 (역할 정의: 운영진/회장/admin)
  const isStaff = !!userProfile && isAdminRole(userProfile.role);

  const generationNumber = generation === ALL_OPTION ? undefined : Number(generation.replace('기', ''));
  const sessionParams = { generationNumber, partName: track === ALL_OPTION ? undefined : track, page };
  const {
    data: sessionPage,
    isLoading: isSessionsLoading,
    isError: isSessionsError,
    isSuccess: isSessionsSuccess,
    isPlaceholderData: isSessionsPlaceholder,
  } = useQuery({
    queryKey: ['gallerySessions', sessionParams],
    queryFn: () => getSessionList(sessionParams),
    enabled: activeTab === 'session',
    placeholderData: keepPreviousData,
  });
  const projectParams = {
    generationNumber,
    category: projectCategory === ALL_OPTION ? undefined : PROJECT_CATEGORY_BY_LABEL[projectCategory],
    page,
  };
  const {
    data: projectPage,
    isLoading: isProjectsLoading,
    isError: isProjectsError,
    isSuccess: isProjectsSuccess,
    isPlaceholderData: isProjectsPlaceholder,
  } = useQuery({
    queryKey: ['galleryProjects', projectParams],
    queryFn: () => getGalleryProjectList(projectParams),
    enabled: activeTab === 'project',
    placeholderData: keepPreviousData,
  });
  const historyParams = { generationNumber, page };
  const {
    data: historyPage,
    isLoading: isHistoriesLoading,
    isError: isHistoriesError,
    isSuccess: isHistoriesSuccess,
    isPlaceholderData: isHistoriesPlaceholder,
  } = useQuery({
    queryKey: ['galleryHistories', historyParams],
    queryFn: () => getHistoryList(historyParams),
    enabled: activeTab === 'history',
    placeholderData: keepPreviousData,
  });
  const { data: generations } = useQuery({ queryKey: GENERATIONS_QUERY_KEY, queryFn: getGenerations });

  const { data: sessionDetail } = useQuery({
    queryKey: ['gallerySessionDetail', selectedId],
    queryFn: () => getSession(selectedId as number),
    enabled: activeTab === 'session' && selectedId !== null,
  });
  const { data: historyDetail } = useQuery({
    queryKey: ['galleryHistoryDetail', selectedId],
    queryFn: () => getHistory(selectedId as number),
    enabled: activeTab === 'history' && selectedId !== null,
  });
  const { data: projectDetail } = useQuery({
    queryKey: ['galleryProjectDetail', selectedId],
    queryFn: () => getGalleryProject(selectedId as number),
    enabled: activeTab === 'project' && selectedId !== null,
  });

  const handleTabChange = (key: string) => {
    setActiveTab(key as GalleryTabKey);
    setSelectedId(null);
    setIsEditModalOpen(false);
    setGeneration(ALL_OPTION);
    setTrack(ALL_OPTION);
    setProjectCategory(ALL_OPTION);
    setPage(1);
  };

  const closeUploadModal = () => setIsUploadModalOpen(false);
  const closeDetailModal = () => setSelectedId(null);
  const openEditModal = () => setIsEditModalOpen(true);
  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setSelectedId(null);
  };
  const invalidateActiveTabList = () => queryClient.invalidateQueries({ queryKey: [LIST_QUERY_KEY_BY_TAB[activeTab]] });

  const handleUploadSuccess = () => {
    invalidateActiveTabList();
    showToast('positive', '등록이 완료되었습니다.');
  };
  const handleEditSuccess = () => {
    invalidateActiveTabList();
    showToast('positive', '변경사항이 저장되었습니다.');
  };
  const handleDeleteSuccess = () => {
    invalidateActiveTabList();
    showToast('positive', '삭제가 완료되었습니다.');
  };

  const generationOptions = useMemo(
    () => [ALL_OPTION, ...toGenerationOptions((generations ?? []).map((item) => item.number))],
    [generations],
  );

  const partOptions = useMemo(() => {
    if (!generations) return [ALL_OPTION];
    if (generation === ALL_OPTION) {
      // 오래된 기수부터 훑되, 각 이름의 마지막 등장 위치로 정렬(뒤집어서 중복 제거 후 재반전). 공통만 맨 앞 고정.
      const flatPartNames = [...generations]
        .sort((a, b) => a.number - b.number)
        .flatMap((item) => item.parts.map((part) => part.name));
      const parts = Array.from(new Set(flatPartNames.slice().reverse()))
        .reverse()
        .sort((a, b) => (a === COMMON_PART_NAME ? -1 : b === COMMON_PART_NAME ? 1 : 0));
      return [ALL_OPTION, ...parts];
    }
    const generationNumber = Number(generation.replace('기', ''));
    const matched = generations.find((item) => item.number === generationNumber);
    return [ALL_OPTION, ...(matched?.parts.map((part) => part.name) ?? [])];
  }, [generations, generation]);

  const sessionCards = sessionPage?.content ?? [];
  const projectCards = projectPage?.content ?? [];
  const historyCards = historyPage?.content ?? [];

  const activePage =
    activeTab === 'session'
      ? {
          totalPage: sessionPage?.totalPages ?? 1,
          size: sessionPage?.size ?? 0,
          isFetched: isSessionsSuccess && !isSessionsPlaceholder,
        }
      : activeTab === 'project'
        ? {
            totalPage: projectPage?.totalPages ?? 1,
            size: projectPage?.size ?? 0,
            isFetched: isProjectsSuccess && !isProjectsPlaceholder,
          }
        : {
            totalPage: historyPage?.totalPages ?? 1,
            size: historyPage?.size ?? 0,
            isFetched: isHistoriesSuccess && !isHistoriesPlaceholder,
          };
  const totalPage = Math.max(1, activePage.totalPage);
  if (activePage.isFetched && page > totalPage) setPage(totalPage);
  const firstCardPosition = (page - 1) * activePage.size;

  const activeCardCount =
    activeTab === 'session' ? sessionCards.length : activeTab === 'project' ? projectCards.length : historyCards.length;

  // 탭 전환·목록 로딩마다 "초기 화면에 보이는 썸네일이 전부 로드되기까지 걸린 시간"을 새로 잰다.
  // 화면 밖 카드는 지연 로드라 전체 개수를 기준으로 하면 스크롤 전엔 절대 안 찍힌다
  const imageLoadRef = useRef({ loadedCount: 0, totalCount: 0, startedAt: 0, fired: false });
  useEffect(() => {
    imageLoadRef.current = {
      loadedCount: 0,
      totalCount: Math.min(activeCardCount, INITIAL_VISIBLE_CARD_COUNT),
      startedAt: now(),
      fired: false,
    };
  }, [activeTab, page, activeCardCount]);

  const handleThumbnailLoad = () => {
    const state = imageLoadRef.current;
    state.loadedCount += 1;
    if (state.fired || state.totalCount === 0 || state.loadedCount < state.totalCount) return;
    state.fired = true;
    trackEvent('Image Load Completed', {
      page_path: router.asPath,
      load_duration_ms: now() - state.startedAt,
      image_count: state.totalCount,
      device_type: getDeviceType(),
    });
  };

  const handleCardClick = (tab: GalleryTabKey, id: number, title: string, position: number) => {
    trackEvent('Gallery Card Clicked', {
      gallery_tab: tab,
      item_id: id,
      item_title: title,
      card_position: firstCardPosition + position,
      referrer_path: router.asPath,
    });
    setSelectedId(id);
  };

  // 탭(세션/프로젝트/추억)별로 체류시간·스크롤 깊이를 따로 재기 위해 activeTab이 바뀔 때마다 다시 잰다
  usePageEngagementTracking({
    pagePath: router.asPath,
    exitEvent: 'Gallery Page Exited',
    scrollDepthEvent: 'Gallery Scroll Depth Reached',
    scopeKey: activeTab,
    extraProperties: { gallery_tab: activeTab },
  });

  const UploadModal = UPLOAD_MODAL_BY_TAB[activeTab];

  const renderDetailModal = () => {
    if (activeTab === 'session' && sessionDetail) {
      return (
        <SessionDetailModal
          title={sessionDetail.title}
          badges={[`${sessionDetail.generationNumber}기`, sessionDetail.partName, `${sessionDetail.degree}주차`]}
          description={sessionDetail.description}
          date={toDisplayDate(sessionDetail.sessionDate)}
          imageUrls={sessionDetail.imageUrls}
          onClose={closeDetailModal}
          onEdit={isStaff ? openEditModal : undefined}
        />
      );
    }
    if (activeTab === 'project' && projectDetail) {
      return (
        <ProjectDetailModal
          title={projectDetail.title}
          badges={[`${projectDetail.generationNumber}기`, GALLERY_PROJECT_CATEGORY_LABEL[projectDetail.category]]}
          description={projectDetail.description}
          date={[
            toDisplayDate(projectDetail.startDate),
            toDisplayDate(projectDetail.endDate ?? projectDetail.startDate),
          ]}
          imageUrls={projectDetail.imageUrls}
          onClose={closeDetailModal}
          onEdit={isStaff ? openEditModal : undefined}
        />
      );
    }
    if (activeTab === 'history' && historyDetail) {
      return (
        <HistoryDetailModal
          title={historyDetail.title}
          badges={[`${historyDetail.generationNumber}기`]}
          description={historyDetail.description}
          date={[
            toDisplayDate(historyDetail.startDate),
            toDisplayDate(historyDetail.endDate ?? historyDetail.startDate),
          ]}
          imageUrls={historyDetail.imageUrls}
          onClose={closeDetailModal}
          onEdit={isStaff ? openEditModal : undefined}
        />
      );
    }
    return null;
  };

  const renderEditModal = () => {
    if (activeTab === 'session' && sessionDetail) {
      return (
        <SessionEditModal
          id={sessionDetail.id}
          initialValues={{
            title: sessionDetail.title,
            content: sessionDetail.description,
            generation: String(sessionDetail.generationNumber),
            category: sessionDetail.partName,
            week: String(sessionDetail.degree),
            date: sessionDetail.sessionDate.split('T')[0],
            imageUrls: sessionDetail.imageUrls,
            thumbnailUrl: sessionDetail.thumbnailUrl,
          }}
          onClose={closeEditModal}
          onDeleteSuccess={handleDeleteSuccess}
          onSubmitSuccess={handleEditSuccess}
        />
      );
    }
    if (activeTab === 'project' && projectDetail) {
      return (
        <ProjectEditModal
          id={projectDetail.id}
          initialValues={{
            title: projectDetail.title,
            content: projectDetail.description,
            generation: String(projectDetail.generationNumber),
            category: GALLERY_PROJECT_CATEGORY_LABEL[projectDetail.category],
            dateRange: [projectDetail.startDate, projectDetail.endDate ?? projectDetail.startDate],
            imageUrls: projectDetail.imageUrls,
            thumbnailUrl: projectDetail.imageUrls[0],
          }}
          onClose={closeEditModal}
          onDeleteSuccess={handleDeleteSuccess}
          onSubmitSuccess={handleEditSuccess}
        />
      );
    }
    if (activeTab === 'history' && historyDetail) {
      return (
        <HistoryEditModal
          id={historyDetail.id}
          initialValues={{
            title: historyDetail.title,
            content: historyDetail.description,
            generation: String(historyDetail.generationNumber),
            dateRange: [historyDetail.startDate, historyDetail.endDate ?? historyDetail.startDate],
            imageUrls: historyDetail.imageUrls,
            thumbnailUrl: historyDetail.imageUrls[0],
          }}
          onClose={closeEditModal}
          onDeleteSuccess={handleDeleteSuccess}
          onSubmitSuccess={handleEditSuccess}
        />
      );
    }
    return null;
  };

  return (
    <>
      <Intro title="갤러리" subtitle="멋사 중앙대의 성장과 추억의 기록" />
      <Wrapper ref={contentRef}>
        <Header>
          <GalleryTab items={TABS} activeKey={activeTab} onChange={handleTabChange} size="medium" />
          <FilterRow>
            <FilterGroup>
              <ListboxSelect
                heading="기수 구분"
                value={generation}
                options={generationOptions}
                onChange={(option) => {
                  setGeneration(option);
                  setPage(1);
                }}
              />
              {activeTab === 'session' && (
                <ListboxSelect
                  heading="파트 구분"
                  value={track}
                  options={partOptions}
                  onChange={(option) => {
                    setTrack(option);
                    setPage(1);
                  }}
                />
              )}
              {activeTab === 'project' && (
                <ListboxSelect
                  heading="프로젝트 구분"
                  value={projectCategory}
                  options={PROJECT_CATEGORY_FILTER_OPTIONS}
                  onChange={(option) => {
                    setProjectCategory(option);
                    setPage(1);
                  }}
                />
              )}
            </FilterGroup>
            {isStaff && (
              <AddButtonWrapper>
                <Button
                  variant="solid"
                  color="primary"
                  size="large"
                  trailingIcon={<IcAdd width={20} height={20} />}
                  onClick={() => setIsUploadModalOpen(true)}
                >
                  {ADD_BUTTON_LABEL[activeTab]}
                </Button>
              </AddButtonWrapper>
            )}
          </FilterRow>
        </Header>

        {isUploadModalOpen && <UploadModal onClose={closeUploadModal} onSuccess={handleUploadSuccess} />}
        {selectedId !== null && !isEditModalOpen && renderDetailModal()}
        {selectedId !== null && isEditModalOpen && renderEditModal()}
        <ToastWrapper>
          <Toast {...toastProps} />
        </ToastWrapper>
        {activeTab === 'session' &&
          (isSessionsLoading ? (
            <LoadingArea minHeight={300} />
          ) : isSessionsError ? (
            <EmptyState variant="error" />
          ) : sessionCards.length === 0 ? (
            <EmptyState message="조건에 맞는 게시물이 없습니다." />
          ) : (
            <CardGrid>
              {sessionCards.map((item, index) => (
                <Card
                  key={item.id}
                  thumbnailRatio={16 / 9}
                  thumbnailSrc={item.thumbnailUrl}
                  title={item.title}
                  onClick={() => handleCardClick('session', item.id, item.title, index)}
                  onThumbnailLoad={handleThumbnailLoad}
                  thumbnailPriority={index < INITIAL_VISIBLE_CARD_COUNT}
                  bottomContent={
                    <BottomContent>
                      <BadgeRow>
                        {[`${item.generationNumber}기`, item.partName, `${item.degree}주차`].map((badge) => (
                          <ContentBadge key={badge} text={badge} color="accent" size="medium" />
                        ))}
                      </BadgeRow>
                    </BottomContent>
                  }
                />
              ))}
            </CardGrid>
          ))}
        {activeTab === 'project' &&
          (isProjectsLoading ? (
            <LoadingArea minHeight={300} />
          ) : isProjectsError ? (
            <EmptyState variant="error" />
          ) : projectCards.length === 0 ? (
            <EmptyState message="조건에 맞는 게시물이 없습니다." />
          ) : (
            <CardGrid>
              {projectCards.map((item, index) => (
                <Card
                  key={item.id}
                  thumbnailRatio={16 / 9}
                  thumbnailSrc={item.thumbnailUrl}
                  title={item.title}
                  onClick={() => handleCardClick('project', item.id, item.title, index)}
                  onThumbnailLoad={handleThumbnailLoad}
                  thumbnailPriority={index < INITIAL_VISIBLE_CARD_COUNT}
                  bottomContent={
                    <BottomContent>
                      <BadgeRow>
                        {[`${item.generationNumber}기`, GALLERY_PROJECT_CATEGORY_LABEL[item.category]].map((badge) => (
                          <ContentBadge key={badge} text={badge} color="accent" size="medium" />
                        ))}
                      </BadgeRow>
                      <Period>{toPeriodDisplay(item.startDate, item.endDate)}</Period>
                    </BottomContent>
                  }
                />
              ))}
            </CardGrid>
          ))}
        {activeTab === 'history' &&
          (isHistoriesLoading ? (
            <LoadingArea minHeight={300} />
          ) : isHistoriesError ? (
            <EmptyState variant="error" />
          ) : historyCards.length === 0 ? (
            <EmptyState message="조건에 맞는 게시물이 없습니다." />
          ) : (
            <CardGrid>
              {historyCards.map((item, index) => (
                <Card
                  key={item.id}
                  thumbnailRatio={16 / 9}
                  thumbnailSrc={item.thumbnailUrl}
                  title={item.title}
                  onClick={() => handleCardClick('history', item.id, item.title, index)}
                  onThumbnailLoad={handleThumbnailLoad}
                  thumbnailPriority={index < INITIAL_VISIBLE_CARD_COUNT}
                  bottomContent={
                    <BottomContent>
                      <BadgeRow>
                        <ContentBadge text={`${item.generationNumber}기`} color="accent" size="medium" />
                      </BadgeRow>
                      <Period>{toPeriodDisplay(item.startDate, item.endDate)}</Period>
                    </BottomContent>
                  }
                />
              ))}
            </CardGrid>
          ))}
        {activeCardCount > 0 && (
          <PaginationRow>
            <PaginationNavigation variant="extended" currentPage={page} totalPage={totalPage} onPageChange={setPage} />
          </PaginationRow>
        )}
      </Wrapper>
      <PageScrollbar contentRef={contentRef} />
    </>
  );
};

export default GalleryListSection;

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
  gap: 42px;
`;

const Intro = styled(PageHeader)`
  ${containerCss}
  gap: 24px;
  padding-bottom: 64px;

  @media (max-width: 600px) {
    padding-top: 52px;
  }
`;

const GalleryTab = styled(Tab)`
  @media (max-width: 600px) {
    height: 56px;

    button {
      ${typographyCss(Typography.heading2.bold)}
    }
  }
`;

const FilterRow = styled.div`
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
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
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  column-gap: 20px;
  row-gap: 40px;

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

const BottomContent = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
`;

const BadgeRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`;

const Period = styled.p`
  ${typographyCss(Typography.body1Reading.regular)}
  color: ${Label.alternative};
  margin: 0;
`;
