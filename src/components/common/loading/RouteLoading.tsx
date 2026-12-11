import styled from 'styled-components';
import LayoutFullWidth from '@common/layout/LayoutFullWidth';
import CircularLoading from './CircularLoading';

const RouteLoading = () => {
  return (
    <LayoutFullWidth>
      <SpinnerArea>
        <CircularLoading size={48} />
      </SpinnerArea>
    </LayoutFullWidth>
  );
};

export default RouteLoading;

const SpinnerArea = styled.div`
  width: 100%;
  flex: 1 0 0;
  display: flex;
  align-items: center;
  justify-content: center;
`;
