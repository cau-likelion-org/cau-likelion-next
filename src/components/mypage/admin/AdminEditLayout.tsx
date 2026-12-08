import { ReactNode, Ref } from 'react';
import styled from 'styled-components';

import Button from '@common/button/Button';
import LoadingArea from '@common/loading/LoadingArea';
import EmptyState from '@common/emptyState/EmptyState';
import PageLoadingGate from '@common/pageGate/PageLoadingGate';
import EditButton from '@mypage/admin/EditButton';
import { Label } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

interface AdminEditLayoutProps {
  title: string;
  isAuthorized: boolean;
  isUserProfileError: boolean;
  isEditing: boolean;
  isSaving: boolean;
  isDirty: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
  isDataError: boolean;
  isDataLoaded: boolean;
  loadingIndicator: ReactNode;
  contentRef: Ref<HTMLDivElement>;
  children: ReactNode;
}

const AdminEditLayout = ({
  title,
  isAuthorized,
  isUserProfileError,
  isEditing,
  isSaving,
  isDirty,
  onEdit,
  onCancel,
  onSave,
  isDataError,
  isDataLoaded,
  loadingIndicator,
  contentRef,
  children,
}: AdminEditLayoutProps) => {
  if (!isAuthorized) return <PageLoadingGate isError={isUserProfileError} />;

  return (
    <>
      <TitleRow>
        <PageTitle>{title}</PageTitle>
        <ButtonGroup>
          {isEditing ? (
            <>
              <Button variant="outlined" color="assistive" size="small" onClick={onCancel}>
                취소
              </Button>
              <Button size="small" disabled={!isDirty} onClick={onSave} loading={isSaving}>
                저장
              </Button>
            </>
          ) : (
            <EditButton onClick={onEdit} disabled={!isDataLoaded || isDataError} />
          )}
        </ButtonGroup>
      </TitleRow>
      {isDataError ? (
        <EmptyState variant="error" />
      ) : !isDataLoaded ? (
        <LoadingArea minHeight={300}>{loadingIndicator}</LoadingArea>
      ) : (
        <ContentWrapper ref={contentRef}>{children}</ContentWrapper>
      )}
    </>
  );
};

export default AdminEditLayout;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
`;

const PageTitle = styled.h2`
  margin: 0;
  color: ${Label.normal};
  ${typographyCss(Typography.heading2.bold)}
`;

const ButtonGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const ContentWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
  gap: 40px;
`;
