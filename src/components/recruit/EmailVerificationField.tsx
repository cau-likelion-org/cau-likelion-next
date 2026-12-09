import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import styled from 'styled-components';

import Button from '@common/button/Button';
import TextField from '@common/textField/TextField';
import { IcCircleCheck } from '@assets/svg';
import { applyFieldHeadingCss } from '@recruit/apply/applyFieldStyle';
import { toFieldStatus } from '@recruit/apply/validation';
import { EmailVerificationPurpose, confirmEmailVerification, sendEmailVerification } from 'src/apis/recruitment';
import useCountdown, { formatCountdown } from 'src/hooks/useCountdown';
import { getServerErrorCode, getServerMessage } from '@utils/index';
import { parseKstDateTime } from '@utils/date';
import { isEmailFormatInvalid, isUnfilled } from '@utils/validation';
import { Label, Orange, State } from '@utils/constant/color';
import { media } from '@utils/constant/breakpoint';
import { Typography, typographyCss } from '@utils/constant/typography';

const VERIFICATION_CODE_LENGTH = 6;
const EXPIRED_MESSAGE = '인증 시간이 만료되었습니다. 인증번호를 다시 요청해 주세요.';

export interface EmailVerificationFieldProps {
  required?: boolean;
  purpose: EmailVerificationPurpose;
  email: string;
  emailError?: string;
  isVerified: boolean;
  onEmailChange: (email: string) => void;
  onEmailBlur?: () => void;
  // 인증에 성공하면 가입·비밀번호 재설정 요청에 실을 토큰을, 이메일을 바꿔 인증이 풀리면 null을 넘긴다
  onVerifiedChange: (verificationToken: string | null) => void;
}

const EmailVerificationField = ({
  required = false,
  purpose,
  email,
  emailError,
  isVerified,
  onEmailChange,
  onEmailBlur,
  onVerifiedChange,
}: EmailVerificationFieldProps) => {
  const [code, setCode] = useState('');
  const [verifyError, setVerifyError] = useState<string>();
  const countdown = useCountdown();

  const sendCodeMutation = useMutation({
    mutationFn: () => sendEmailVerification({ email, purpose }),
    networkMode: 'always',
    onSuccess: ({ expiresAt }) => {
      setVerifyError(undefined);
      setCode('');
      countdown.start(Math.max(0, Math.ceil((parseKstDateTime(expiresAt).getTime() - Date.now()) / 1000)));
    },
  });

  const verifyCodeMutation = useMutation({
    mutationFn: () => confirmEmailVerification({ email, purpose, code }),
    networkMode: 'always',
    onSuccess: ({ verificationToken }) => {
      onVerifiedChange(verificationToken);
      countdown.stop();
    },
    onError: (error) => {
      const errorCode = getServerErrorCode(error);
      if (errorCode === 'RECRUITMENT_EMAIL_CODE_MISMATCH') return setVerifyError('인증번호가 일치하지 않습니다.');
      if (errorCode === 'RECRUITMENT_EMAIL_CODE_EXPIRED') {
        countdown.stop();
        return setVerifyError(EXPIRED_MESSAGE);
      }
      if (errorCode === 'RECRUITMENT_EMAIL_CODE_ATTEMPTS_EXCEEDED') {
        countdown.stop();
        return setVerifyError('인증번호 입력 횟수를 초과했습니다. 인증번호를 다시 요청해 주세요.');
      }
      setVerifyError('인증에 실패했습니다. 다시 시도해 주세요.');
    },
  });

  const changeEmail = (value: string) => {
    onEmailChange(value);
    onVerifiedChange(null);
    setVerifyError(undefined);
    setCode('');
    countdown.stop();
    sendCodeMutation.reset();
  };

  // 비밀번호 재설정은 이번 회차에 계정이 없으면 인증번호를 보내지 않는다
  const noAccountError =
    getServerErrorCode(sendCodeMutation.error) === 'RECRUITMENT_APPLICANT_NOT_FOUND'
      ? '지원서 작성 시 등록한 이메일이 아니에요.'
      : undefined;
  const emailFieldError = emailError ?? noAccountError;

  const codeField = (() => {
    if (sendCodeMutation.isError && !noAccountError) {
      const isTooSoon = getServerErrorCode(sendCodeMutation.error) === 'RECRUITMENT_EMAIL_RESEND_TOO_SOON';
      return {
        status: 'negative' as const,
        description:
          (isTooSoon && getServerMessage(sendCodeMutation.error)) ||
          '인증번호 발송에 실패했습니다. 다시 시도해 주세요.',
      };
    }
    if (countdown.isExpired) return { status: 'negative' as const, description: EXPIRED_MESSAGE };
    if (verifyError) return { status: 'negative' as const, description: verifyError };
    return { status: 'normal' as const, description: undefined };
  })();

  const canSendCode = !isUnfilled(email) && !isEmailFormatInvalid(email) && !isVerified && !countdown.isRunning;
  const canVerifyCode = code.length === VERIFICATION_CODE_LENGTH && countdown.isRunning && !isVerified;

  const codeTrailing = (() => {
    if (isVerified) {
      return (
        <VerifiedIcon>
          <IcCircleCheck width={22} height={22} />
        </VerifiedIcon>
      );
    }
    return countdown.isRunning && <Timer>{formatCountdown(countdown.remainingSeconds)}</Timer>;
  })();

  return (
    <Wrapper>
      <Row>
        <EmailTextField
          heading="이메일"
          required={required}
          type="email"
          placeholder="example@email.com"
          autoComplete="email"
          value={email}
          disabled={isVerified}
          status={toFieldStatus(emailFieldError)}
          description={emailFieldError}
          onChange={(event) => changeEmail(event.target.value.trim())}
          onBlur={onEmailBlur}
        />
        <SendCodeButton
          disabled={!canSendCode}
          loading={sendCodeMutation.isPending}
          onClick={() => sendCodeMutation.mutate()}
        >
          {countdown.isExpired ? '재발송' : '인증번호 받기'}
        </SendCodeButton>
      </Row>
      <Row>
        <TextField
          aria-label="인증번호"
          inputMode="numeric"
          placeholder="인증번호 6자리"
          autoComplete="one-time-code"
          maxLength={isVerified ? undefined : VERIFICATION_CODE_LENGTH}
          value={isVerified ? '이메일이 인증되었습니다.' : code}
          readOnly={isVerified}
          status={codeField.status}
          description={codeField.description}
          trailingContent={codeTrailing}
          onChange={(event) => {
            setCode(event.target.value.replace(/\D/g, ''));
            setVerifyError(undefined);
          }}
        />
        <ActionButton
          disabled={!canVerifyCode}
          loading={verifyCodeMutation.isPending}
          onClick={() => verifyCodeMutation.mutate()}
        >
          확인
        </ActionButton>
      </Row>
    </Wrapper>
  );
};

export default EmailVerificationField;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;

  ${media.xs} {
    gap: 18px;
  }
`;

const Row = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;

  ${media.xs} {
    flex-direction: column;
  }
`;

const EmailTextField = styled(TextField)`
  ${applyFieldHeadingCss}

  input:disabled {
    color: ${Label.alternative};
    cursor: default;
  }
`;

const ActionButton = styled(Button)`
  flex-shrink: 0;
  width: 144px;

  ${media.xs} {
    width: 100%;
    padding: 9px 20px;
    border-radius: 10px;
    ${typographyCss(Typography.body2Normal.bold)}
  }
`;

const SendCodeButton = styled(ActionButton)`
  margin-top: calc(22px * 1.364 + 8px);

  ${media.xs} {
    margin-top: 0;
  }
`;

const Timer = styled.span`
  flex-shrink: 0;
  padding: 2px 4px;
  color: ${State.info};
  ${typographyCss(Typography.label1Normal.bold)}
`;

const VerifiedIcon = styled.span`
  display: flex;
  flex-shrink: 0;
  color: ${Orange.o500};
`;
