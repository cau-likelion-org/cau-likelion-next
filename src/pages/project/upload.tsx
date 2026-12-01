import { ReactElement } from 'react';

import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import WebOnlyGate from '@common/pageGate/WebOnlyGate';
import PageLoadingGate from '@common/pageGate/PageLoadingGate';
import ProjectUploadForm from '@project/upload/ProjectUploadForm';
import { isAdminRole } from '@utils/role';
import useRoleGuard from 'src/apis/useRoleGuard';

const ProjectUpload = () => {
  const { isAuthorized, isUserProfileError } = useRoleGuard(isAdminRole, {
    loginPath: '/project',
    forbiddenPath: '/project',
  });

  if (!isAuthorized) return <PageLoadingGate isError={isUserProfileError} />;

  return <ProjectUploadForm />;
};

ProjectUpload.getLayout = function getLayout(page: ReactElement) {
  return (
    <LayoutFullWidth>
      <WebOnlyGate>{page}</WebOnlyGate>
    </LayoutFullWidth>
  );
};

export default ProjectUpload;
