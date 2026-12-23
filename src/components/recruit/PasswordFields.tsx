import { useState } from 'react';
import styled from 'styled-components';

import { IcEye, IcEyeSlash } from '@assets/svg';
import TextField from '@common/textField/TextField';
import { applyFieldHeadingCss } from '@recruit/apply/applyFieldStyle';
import { PASSWORD_CAPTION, PASSWORD_MISMATCH_MESSAGE, toFieldStatus } from '@recruit/apply/validation';
import { getPasswordError, isUnfilled } from '@utils/validation';
import { Label } from '@utils/constant/color';

export const isPasswordFieldsValid = (password: string, passwordConfirm: string) =>
  !isUnfilled(password) && !getPasswordError(password) && passwordConfirm === password;

interface VisibilityToggleProps {
  visible: boolean;
  onToggle: () => void;
}

const VisibilityToggle = ({ visible, onToggle }: VisibilityToggleProps) => (
  <ToggleButton
    type="button"
    aria-label={visible ? '비밀번호 숨기기' : '비밀번호 보기'}
    onMouseDown={(event) => event.preventDefault()}
    onClick={onToggle}
  >
    {visible ? <IcEye width={22} height={22} /> : <IcEyeSlash width={22} height={22} />}
  </ToggleButton>
);

export interface PasswordFieldsProps {
  heading: string;
  required?: boolean;
  password: string;
  passwordConfirm: string;
  onPasswordChange: (password: string) => void;
  onPasswordConfirmChange: (passwordConfirm: string) => void;
}

const PasswordFields = ({
  heading,
  required = false,
  password,
  passwordConfirm,
  onPasswordChange,
  onPasswordConfirmChange,
}: PasswordFieldsProps) => {
  const [touched, setTouched] = useState({ password: false, passwordConfirm: false });
  const [visible, setVisible] = useState({ password: false, passwordConfirm: false });

  const passwordError = touched.password ? getPasswordError(password) : undefined;
  const passwordConfirmError =
    touched.passwordConfirm && !isUnfilled(passwordConfirm) && passwordConfirm !== password
      ? PASSWORD_MISMATCH_MESSAGE
      : undefined;

  return (
    <>
      <PasswordTextField
        heading={heading}
        required={required}
        type={visible.password ? 'text' : 'password'}
        placeholder="8자 이상 입력해 주세요"
        autoComplete="new-password"
        value={password}
        trailingContent={
          <VisibilityToggle
            visible={visible.password}
            onToggle={() => setVisible((prev) => ({ ...prev, password: !prev.password }))}
          />
        }
        status={toFieldStatus(passwordError)}
        caption={PASSWORD_CAPTION}
        description={passwordError}
        onChange={(event) => onPasswordChange(event.target.value)}
        onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
      />
      <PasswordTextField
        heading="비밀번호 확인"
        required={required}
        type={visible.passwordConfirm ? 'text' : 'password'}
        placeholder="비밀번호를 한 번 더 입력해 주세요"
        autoComplete="new-password"
        value={passwordConfirm}
        trailingContent={
          <VisibilityToggle
            visible={visible.passwordConfirm}
            onToggle={() => setVisible((prev) => ({ ...prev, passwordConfirm: !prev.passwordConfirm }))}
          />
        }
        status={toFieldStatus(passwordConfirmError)}
        description={passwordConfirmError}
        onChange={(event) => onPasswordConfirmChange(event.target.value)}
        onBlur={() => setTouched((prev) => ({ ...prev, passwordConfirm: true }))}
      />
    </>
  );
};

export default PasswordFields;

const PasswordTextField = styled(TextField)`
  ${applyFieldHeadingCss}
`;

const ToggleButton = styled.button`
  display: flex;
  flex-shrink: 0;
  padding: 1px;
  border: none;
  background: none;
  color: ${Label.alternative};
  cursor: pointer;
`;
