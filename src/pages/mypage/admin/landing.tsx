import { ReactElement, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import WebOnlyGate from '@common/pageGate/WebOnlyGate';
import LeaveConfirmAlert from '@common/alert/LeaveConfirmAlert';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import MyPageShell from '@mypage/MyPageShell';
import AdminEditLayout from '@mypage/admin/AdminEditLayout';
import LinearLoading from '@common/loading/LinearLoading';
import IntroduceSection, { LandingMetrics, isMetricsInvalid } from '@mypage/admin/landing/IntroduceSection';
import TrackSection, { TrackIntroItem, isTrackItemInvalid } from '@mypage/admin/landing/TrackSection';
import ActivitySection, {
  ActivityIntroItem,
  isActivityItemInvalid,
  PAGE_NAVIGATION_LABEL,
  PAGE_NAVIGATION_BY_LABEL,
} from '@mypage/admin/landing/ActivitySection';
import ProjectSection, { FeaturedProject, isProjectSelectionInvalid } from '@mypage/admin/landing/ProjectSection';
import FAQSection from '@mypage/admin/landing/FAQSection';
import { FaqItem, isFaqItemInvalid } from '@mypage/FaqCardList';
import { syncListSection } from '@utils/listSync';
import { resizeImageFile } from '@utils/resizeImage';
import useLeaveGuard from 'src/hooks/useLeaveGuard';
import useServerDraft from 'src/hooks/useServerDraft';
import useToast from 'src/hooks/useToast';
import useRequiredFieldsSave from 'src/hooks/useRequiredFieldsSave';
import { getTracks, createTrack, updateTrack, deleteTrack, TrackResponse } from 'src/apis/track';
import { getActivities, createActivity, updateActivity, deleteActivity, ActivityResponse } from 'src/apis/activity';
import { getFaqs, createFaq, updateFaq, deleteFaq, FaqResponse } from 'src/apis/faq';
import { getIntroduce, updateIntroduce, IntroduceResponse } from 'src/apis/introduce';
import {
  getAdminProjectList,
  updateProjectExposure,
  AdminProjectListItem,
  PROJECT_CATEGORY_LABEL,
} from 'src/apis/project';
import { uploadFile } from 'src/apis/upload';
import useRoleGuard from 'src/apis/useRoleGuard';
import useTokenStore from 'src/store/useTokenStore';
import { canManageSitePages } from '@utils/role';

const trackToLocal = (track: TrackResponse): TrackIntroItem => ({
  id: String(track.id),
  nameKo: track.koName,
  nameEn: track.enName,
  description: track.introduction,
  techStack: track.techStack,
});
const trackToRequest = (item: TrackIntroItem) => ({
  koName: item.nameKo,
  enName: item.nameEn,
  introduction: item.description,
  techStack: item.techStack,
});

const activityToLocal = (activity: ActivityResponse): ActivityIntroItem => ({
  id: String(activity.id),
  title: activity.name,
  imageName: activity.imageUrl,
  imageFileName: '',
  subtitle: activity.introduction,
  description: activity.description,
  buttonText: activity.buttonName,
  href: PAGE_NAVIGATION_LABEL[activity.pageNavigation],
});
const activityToRequest = (item: ActivityIntroItem) => ({
  name: item.title,
  imageUrl: item.imageName,
  introduction: item.subtitle,
  description: item.description,
  buttonName: item.buttonText,
  pageNavigation: PAGE_NAVIGATION_BY_LABEL[item.href],
});

const faqToLocal = (faq: FaqResponse): FaqItem => ({ id: String(faq.id), question: faq.question, answer: faq.answer });
const faqToRequest = (item: FaqItem) => ({ question: item.question, answer: item.answer });

const ACTIVITY_IMAGE_MAX_DIMENSION = 1200;

const DEFAULT_INTRODUCE_METRICS: LandingMetrics = { generationCount: '', graduateCount: '', projectCount: '' };
const introduceToLocal = (introduce: IntroduceResponse): LandingMetrics => ({
  generationCount: introduce.cumulativeGenerations,
  graduateCount: introduce.cumulativeGraduates,
  projectCount: introduce.cumulativeProjects,
});
const introduceToRequest = (item: LandingMetrics) => ({
  cumulativeGenerations: item.generationCount,
  cumulativeGraduates: item.graduateCount,
  cumulativeProjects: item.projectCount,
});

const projectToLocal = (project: AdminProjectListItem): FeaturedProject => ({
  id: String(project.id),
  name: project.title,
  generation: `${project.generationNumber}기`,
  category: PROJECT_CATEGORY_LABEL[project.category],
  selected: project.isExposed,
  thumbnail: project.thumbnail,
});

const MyPageAdminLanding = () => {
  const tokenState = useTokenStore((state) => state.token);
  const queryClient = useQueryClient();

  const { isAuthorized, isUserProfileError } = useRoleGuard(canManageSitePages);

  // 편집 화면이라 창 포커스 시 백그라운드 재조회로 입력 중인 값이 덮어써지지 않도록 자동 재조회를 끔
  const { data: introduce, isError: isIntroduceError } = useQuery({
    queryKey: ['adminIntroduce'],
    queryFn: () => getIntroduce(tokenState),
    refetchOnWindowFocus: false,
  });
  const { data: tracks, isError: isTracksError } = useQuery({
    queryKey: ['adminTracks'],
    queryFn: () => getTracks(tokenState),
    refetchOnWindowFocus: false,
  });
  const { data: activities, isError: isActivitiesError } = useQuery({
    queryKey: ['adminActivities'],
    queryFn: () => getActivities(tokenState),
    refetchOnWindowFocus: false,
  });
  const { data: projects, isError: isProjectsError } = useQuery({
    queryKey: ['adminProjects'],
    queryFn: getAdminProjectList,
    refetchOnWindowFocus: false,
  });
  const { data: faqs, isError: isFaqsError } = useQuery({
    queryKey: ['adminFaqs'],
    queryFn: () => getFaqs(tokenState),
    refetchOnWindowFocus: false,
  });
  const isDataLoaded =
    introduce !== undefined &&
    tracks !== undefined &&
    activities !== undefined &&
    projects !== undefined &&
    faqs !== undefined;
  const isDataError = isIntroduceError || isTracksError || isActivitiesError || isProjectsError || isFaqsError;
  const dataLoadProgress =
    [introduce, tracks, activities, projects, faqs].filter((item) => item !== undefined).length / 5;

  const [isEditing, setIsEditing] = useState(false);
  const [introduceMetrics, setIntroduceMetrics, introduceDraft] = useServerDraft(
    [introduce],
    () => (introduce ? introduceToLocal(introduce) : DEFAULT_INTRODUCE_METRICS),
    isEditing,
  );
  const [trackItems, setTrackItems, trackDraft] = useServerDraft<TrackIntroItem[]>(
    [tracks],
    () => (tracks ?? []).map(trackToLocal),
    isEditing,
  );
  const [activityItems, setActivityItems, activityDraft] = useServerDraft<ActivityIntroItem[]>(
    [activities],
    () => (activities ?? []).map(activityToLocal),
    isEditing,
  );
  const pendingImagesRef = useRef(new Map<string, File>());
  const [projectItems, setProjectItems, projectDraft] = useServerDraft<FeaturedProject[]>(
    [projects],
    () => (projects ?? []).map(projectToLocal),
    isEditing,
  );
  const [faqItems, setFaqItems, faqDraft] = useServerDraft<FaqItem[]>(
    [faqs],
    () => (faqs ?? []).map(faqToLocal),
    isEditing,
  );
  const { showToast, toastProps } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const contentRef = useRef<HTMLDivElement>(null);
  const { showErrors, validate, hideErrors } = useRequiredFieldsSave(contentRef);

  const getSavedItems = () => ({
    introduceMetrics: introduceDraft.getSaved(),
    trackItems: trackDraft.getSaved(),
    activityItems: activityDraft.getSaved(),
    projectItems: projectDraft.getSaved(),
    faqItems: faqDraft.getSaved(),
  });
  const isDirty =
    isEditing &&
    JSON.stringify({ introduceMetrics, trackItems, activityItems, projectItems, faqItems }) !==
      JSON.stringify(getSavedItems());
  const { isConfirmOpen, confirmLeave, cancelLeave } = useLeaveGuard(isDirty);

  const handleCancel = () => {
    [introduceDraft, trackDraft, activityDraft, projectDraft, faqDraft].forEach((draft) => draft.reset());
    hideErrors();
    setIsEditing(false);
  };

  const handleSave = async () => {
    const hasError =
      isMetricsInvalid(introduceMetrics) ||
      trackItems.some(isTrackItemInvalid) ||
      activityItems.some(isActivityItemInvalid) ||
      isProjectSelectionInvalid(projectItems) ||
      faqItems.some(isFaqItemInvalid);

    if (!validate(hasError)) return;
    setIsSaving(true);
    try {
      const uploadedActivityItems = await Promise.all(
        activityItems.map(async (item) => {
          const file = pendingImagesRef.current.get(item.imageName);
          if (!file) return item;
          const { url } = await uploadFile(
            tokenState,
            'ACTIVITY',
            await resizeImageFile(file, 'image/webp', ACTIVITY_IMAGE_MAX_DIMENSION),
          );
          return { ...item, imageName: url };
        }),
      );
      await Promise.all([
        JSON.stringify(introduceMetrics) !== JSON.stringify(introduceDraft.getSaved()) &&
          updateIntroduce(tokenState, introduceToRequest(introduceMetrics)),
        syncListSection({
          currentItems: trackItems,
          originalItems: tracks ?? [],
          toLocal: trackToLocal,
          toRequest: trackToRequest,
          create: (form) => createTrack(tokenState, form),
          update: (id, form) => updateTrack(tokenState, id, form),
          remove: (id) => deleteTrack(tokenState, id),
        }),
        syncListSection({
          currentItems: uploadedActivityItems,
          originalItems: activities ?? [],
          toLocal: activityToLocal,
          toRequest: activityToRequest,
          create: (form) => createActivity(tokenState, form),
          update: (id, form) => updateActivity(tokenState, id, form),
          remove: (id) => deleteActivity(tokenState, id),
        }),
        JSON.stringify(projectItems) !== JSON.stringify(projectDraft.getSaved()) &&
          updateProjectExposure(
            tokenState,
            projectItems.filter((project) => project.selected).map((project) => Number(project.id)),
          ),
        syncListSection({
          currentItems: faqItems,
          originalItems: faqs ?? [],
          toLocal: faqToLocal,
          toRequest: faqToRequest,
          create: (form) => createFaq(tokenState, form),
          update: (id, form) => updateFaq(tokenState, id, form),
          remove: (id) => deleteFaq(tokenState, id),
        }),
      ]);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['adminIntroduce'] }),
        queryClient.invalidateQueries({ queryKey: ['adminTracks'] }),
        queryClient.invalidateQueries({ queryKey: ['adminActivities'] }),
        queryClient.invalidateQueries({ queryKey: ['adminProjects'] }),
        queryClient.invalidateQueries({ queryKey: ['adminFaqs'] }),
      ]);
      showToast('positive', '변경사항이 저장되었습니다.');
      setIsEditing(false);
    } catch {
      showToast('negative', '저장 중 오류가 발생했습니다.\n다시 시도해 주세요.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleActivityImageSelect = (id: string, file: File) => {
    const localUrl = URL.createObjectURL(file);
    pendingImagesRef.current.set(localUrl, file);
    setActivityItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, imageName: localUrl, imageFileName: file.name } : item)),
    );
  };

  return (
    <>
      <AdminEditLayout
        title="랜딩페이지 관리"
        isAuthorized={isAuthorized}
        isUserProfileError={isUserProfileError}
        isEditing={isEditing}
        isSaving={isSaving}
        isDirty={isDirty}
        onEdit={() => setIsEditing(true)}
        onCancel={handleCancel}
        onSave={handleSave}
        isDataError={isDataError}
        isDataLoaded={isDataLoaded}
        loadingIndicator={<LinearLoading progress={dataLoadProgress} />}
        contentRef={contentRef}
      >
        <IntroduceSection
          metrics={introduceMetrics}
          onChange={setIntroduceMetrics}
          showErrors={showErrors}
          disabled={!isEditing}
        />
        <TrackSection items={trackItems} onChange={setTrackItems} showErrors={showErrors} disabled={!isEditing} />
        <ActivitySection
          items={activityItems}
          onChange={setActivityItems}
          showErrors={showErrors}
          disabled={!isEditing}
          onSelectImage={handleActivityImageSelect}
        />
        <ProjectSection
          projects={projectItems}
          onChange={setProjectItems}
          showErrors={showErrors}
          disabled={!isEditing}
        />
        <FAQSection items={faqItems} onChange={setFaqItems} showErrors={showErrors} disabled={!isEditing} />
      </AdminEditLayout>
      {isConfirmOpen && <LeaveConfirmAlert onCancel={cancelLeave} onConfirm={confirmLeave} />}
      <ToastWrapper>
        <Toast {...toastProps} />
      </ToastWrapper>
    </>
  );
};

MyPageAdminLanding.getLayout = function getLayout(page: ReactElement) {
  return (
    <LayoutFullWidth>
      <MyPageShell active="admin-landing">
        <WebOnlyGate>{page}</WebOnlyGate>
      </MyPageShell>
    </LayoutFullWidth>
  );
};

export default MyPageAdminLanding;
