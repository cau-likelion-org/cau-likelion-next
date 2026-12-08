import ErrorPageContent from '@common/errorPage/ErrorPageContent';

const ServerError = () => <ErrorPageContent variant="error" message="일시적인 오류가 발생했어요." canRetry />;

export default ServerError;
