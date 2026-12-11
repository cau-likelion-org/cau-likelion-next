import { useState } from 'react';
import { useRouter } from 'next/router';
import { useMutation } from '@tanstack/react-query';
import styled from 'styled-components';

import Button from '@common/button/Button';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import EmailVerificationField from '@recruit/EmailVerificationField';
import RecruitPageHeader from '@recruit/RecruitPageHeader';
import PasswordFields, { isPasswordFieldsValid } from '@recruit/PasswordFields';
import { EMAIL_FORMAT_MESSAGE } from '@recruit/apply/validation';
import { resetApplicantPassword } from 'src/apis/recruitment';
import { getServerErrorCode } from '@utils/index';
import { isEmailFormatInvalid, isUnfilled } from '@utils/validation';
import { media } from '@utils/constant/breakpoint';

const PasswordResetForm = () => {
  const router = useRouter();
  const [step, setStep] = useState<'verify' | 'password'>('verify');
  const [email, setEmail] = useState('');
  const [isEmailTouched, setIsEmailTouched] = useState(false);
  const [verificationToken, setVerificationToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');

  const resetMutation = useMutation({
    mutationFn: resetApplicantPassword,
    networkMode: 'always',
    onSuccess: () => router.replace({ pathname: '/recruit/history', query: { passwordChanged: 'true' } }),
    // 인증 후 30분이 지나 토큰이 만료되면 이메일 인증부터 다시 받는다
    onError: (error) => {
      if (getServerErrorCode(error) !== 'RECRUITMENT_INVALID_VERIFICATION_TOKEN') return;
      setVerificationToken(null);
      setStep('verify');
    },
  });

  const emailError =
    isEmailTouched && !isUnfilled(email) && isEmailFormatInvalid(email) ? EMAIL_FORMAT_MESSAGE : undefined;

  if (step === 'verify') {
    return (
      <Wrapper>
        <RecruitPageHeader
          align="center"
          title="비밀번호 재설정"
          subtitle="지원서 작성 시 등록한 이메일로 인증번호를 보내드립니다."
        />
        <Fields>
          <EmailVerificationField
            purpose="PASSWORD_RESET"
            email={email}
            emailError={emailError}
            isVerified={!!verificationToken}
            onEmailChange={setEmail}
            onEmailBlur={() => setIsEmailTouched(true)}
            onVerifiedChange={setVerificationToken}
          />
          <FullWidthButton disabled={!verificationToken} onClick={() => setStep('password')}>
            다음
          </FullWidthButton>
        </Fields>
      </Wrapper>
    );
  }

  return (
    <Wrapper>
      <RecruitPageHeader align="center" title="비밀번호 재설정" subtitle="새로 사용할 비밀번호를 입력해 주세요." />
      <Fields>
        <PasswordFields
          heading="새 비밀번호"
          password={password}
          passwordConfirm={passwordConfirm}
          onPasswordChange={setPassword}
          onPasswordConfirmChange={setPasswordConfirm}
        />
        <FullWidthButton
          disabled={!isPasswordFieldsValid(password, passwordConfirm)}
          loading={resetMutation.isPending}
          onClick={() => verificationToken && resetMutation.mutate({ verificationToken, newPassword: password })}
        >
          비밀번호 변경
        </FullWidthButton>
      </Fields>
      <ToastWrapper>
        <Toast
          variant="negative"
          text="이메일과 비밀번호를 확인해 주세요."
          show={resetMutation.isError}
          onHidden={() => resetMutation.reset()}
        />
      </ToastWrapper>
    </Wrapper>
  );
};

export default PasswordResetForm;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 62px;
  width: 100%;
  max-width: 520px;

  ${media.xs} {
    gap: 52px;
  }
`;

const Fields = styled.div`
  display: flex;
  flex-direction: column;
  gap: 42px;
  width: 100%;
`;

const FullWidthButton = styled(Button)`
  width: 100%;

  ${media.xs} {
    margin-top: 10px;
  }
`;
