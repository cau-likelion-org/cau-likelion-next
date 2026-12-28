import styled from 'styled-components';

import { IcEye, IcEyeSlash } from '@assets/svg';
import { Label } from '@utils/constant/color';

export interface PasswordVisibilityToggleProps {
  visible: boolean;
  onToggle: () => void;
}

const PasswordVisibilityToggle = ({ visible, onToggle }: PasswordVisibilityToggleProps) => (
  <ToggleButton
    type="button"
    aria-label={visible ? '비밀번호 숨기기' : '비밀번호 보기'}
    onMouseDown={(event) => event.preventDefault()}
    onClick={onToggle}
  >
    {visible ? <IcEye width={22} height={22} /> : <IcEyeSlash width={22} height={22} />}
  </ToggleButton>
);

export default PasswordVisibilityToggle;

const ToggleButton = styled.button`
  display: flex;
  flex-shrink: 0;
  padding: 1px;
  border: none;
  background: none;
  color: ${Label.alternative};
  cursor: pointer;
`;
