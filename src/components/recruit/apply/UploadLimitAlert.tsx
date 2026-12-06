import Alert from '@common/alert/Alert';
import { getServerErrorCode } from '@utils/index';

export const isUploadLimitError = (error: unknown) =>
  getServerErrorCode(error) === 'RECRUITMENT_UPLOAD_TOO_MANY_REQUESTS';

export interface UploadLimitAlertProps {
  onClose: () => void;
}

const UploadLimitAlert = ({ onClose }: UploadLimitAlertProps) => (
  <Alert
    heading="파일 업로드 한도를 초과하였습니다."
    body="문의 채널로 연락 바랍니다."
    onDimmerClick={onClose}
    actions={[{ label: '확인', variant: 'primary', onClick: onClose }]}
  />
);

export default UploadLimitAlert;
