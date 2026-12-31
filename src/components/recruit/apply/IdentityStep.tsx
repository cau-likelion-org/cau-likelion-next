import { useId, useState } from 'react';
import { useRouter } from 'next/router';
import { useMutation } from '@tanstack/react-query';
import styled from 'styled-components';

import Alert from '@common/alert/Alert';
import Button from '@common/button/Button';
import Checkbox from '@common/checkbox/Checkbox';
import TextField from '@common/textField/TextField';
import Toast from '@common/toast/Toast';
import { ToastWrapper } from '@common/toast/toastLayout';
import EmailVerificationField from '@recruit/EmailVerificationField';
import PasswordFields, { isPasswordFieldsValid } from '@recruit/PasswordFields';
import { ApplicantProfile, getApplicantStatus, signupApplicant } from 'src/apis/recruitment';
import useToast from 'src/hooks/useToast';
import { getServerErrorCode } from '@utils/index';
import {
  formatPhoneNumber,
  isEmailFormatInvalid,
  isPhoneFormatInvalid,
  isUnfilled,
  toPhoneDigits,
} from '@utils/validation';
import { Label } from '@utils/constant/color';
import { media } from '@utils/constant/breakpoint';
import { Typography, typographyCss } from '@utils/constant/typography';

import ApplyConfirmModal from './ApplyConfirmModal';
import ApplyNoticeModal from './ApplyNoticeModal';
import PrivacyConsentDetail from './PrivacyConsentDetail';
import { applyFieldHeadingCss } from './applyFieldStyle';
import { EMAIL_FORMAT_MESSAGE, PHONE_FORMAT_MESSAGE, toFieldStatus } from './validation';

type FieldKey = 'name' | 'phone' | 'email';
type Dialog = 'confirm' | 'inProgress' | 'submitted' | 'closed';

export interface IdentityStepProps {
  // 비밀번호는 작성 중인 지원서를 브라우저에 암호화해 저장할 키를 만드는 데 쓴다
  onComplete: (applicant: ApplicantProfile, password: string, accessToken: string) => void;
}

const IdentityStep = ({ onComplete }: IdentityStepProps) => {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [isAgreed, setIsAgreed] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const detailId = useId();
  const [touched, setTouched] = useState<Record<FieldKey, boolean>>({
    name: false,
    phone: false,
    email: false,
  });
  const [verificationToken, setVerificationToken] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const { showToast, toastProps } = useToast();

  const createAccountMutation = useMutation({
    mutationFn: signupApplicant,
    networkMode: 'always',
    onSuccess: ({ accessToken }) => {
      setDialog(null);
      onComplete({ name, phone, email }, password, accessToken);
    },
    onError: (error) => {
      const errorCode = getServerErrorCode(error);
      if (errorCode === 'RECRUITMENT_APPLICATION_IN_PROGRESS') return setDialog('inProgress');
      if (errorCode === 'RECRUITMENT_ALREADY_APPLIED') return setDialog('submitted');
      if (errorCode === 'RECRUITMENT_NOT_IN_APPLY_PERIOD') return setDialog('closed');
      setDialog(null);
      // 인증 후 30분이 지나 토큰이 만료되면 이메일 인증부터 다시 받는다
      if (errorCode === 'RECRUITMENT_INVALID_VERIFICATION_TOKEN') return expireVerification();
      showToast('negative', '계정을 생성하지 못했습니다.\n다시 시도해 주세요.');
    },
  });

  const expireVerification = () => {
    setVerificationToken(null);
    showToast('negative', '이메일 인증이 만료되었습니다.\n다시 인증해 주세요.');
  };

  // 계정을 만들기 전에 이미 작성 중이거나 제출한 지원자인지 먼저 확인한다
  const statusMutation = useMutation({
    mutationFn: getApplicantStatus,
    networkMode: 'always',
    onSuccess: (status) => {
      if (status === 'IN_PROGRESS') return setDialog('inProgress');
      if (status === 'APPLIED') return setDialog('submitted');
      setDialog('confirm');
    },
    onError: (error) => {
      if (getServerErrorCode(error) === 'RECRUITMENT_INVALID_VERIFICATION_TOKEN') return expireVerification();
      showToast('negative', '지원 상태를 확인하지 못했습니다.\n다시 시도해 주세요.');
    },
  });

  const touch = (key: FieldKey) => setTouched((prev) => ({ ...prev, [key]: true }));

  const phoneError = touched.phone && isPhoneFormatInvalid(phone) ? PHONE_FORMAT_MESSAGE : undefined;
  const emailError = touched.email && isEmailFormatInvalid(email) ? EMAIL_FORMAT_MESSAGE : undefined;

  const canProceed =
    !isUnfilled(name) &&
    !isUnfilled(phone) &&
    !isPhoneFormatInvalid(phone) &&
    !!verificationToken &&
    isPasswordFieldsValid(password, passwordConfirm) &&
    isAgreed;

  return (
    <Wrapper>
      <Fields>
        <ApplyTextField
          heading="이름"
          required
          placeholder="홍길동"
          maxLength={10}
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onBlur={() => touch('name')}
        />
        <ApplyTextField
          heading="전화번호"
          required
          type="tel"
          inputMode="numeric"
          placeholder="01012345678"
          autoComplete="tel"
          value={phone}
          status={toFieldStatus(phoneError)}
          description={phoneError}
          onChange={(event) => setPhone(toPhoneDigits(event.target.value))}
          onBlur={() => touch('phone')}
        />
        <EmailVerificationField
          required
          purpose="SIGNUP"
          email={email}
          emailError={emailError}
          isVerified={!!verificationToken}
          onEmailChange={setEmail}
          onEmailBlur={() => touch('email')}
          onVerifiedChange={setVerificationToken}
        />
        <PasswordFields
          heading="비밀번호"
          required
          password={password}
          passwordConfirm={passwordConfirm}
          onPasswordChange={setPassword}
          onPasswordConfirmChange={setPasswordConfirm}
        />
        <Agreement>
          <AgreementRow>
            <Checkbox label="[필수] 개인정보 수집·이용에 동의합니다" checked={isAgreed} onChange={setIsAgreed} />
            <DetailButton
              type="button"
              aria-expanded={isDetailOpen}
              aria-controls={isDetailOpen ? detailId : undefined}
              onClick={() => setIsDetailOpen((prev) => !prev)}
            >
              {isDetailOpen ? '내용 확인 취소' : '내용 확인'}
            </DetailButton>
          </AgreementRow>
          {isDetailOpen && <PrivacyConsentDetail id={detailId} />}
        </Agreement>
      </Fields>
      <Button
        disabled={!canProceed}
        loading={statusMutation.isPending}
        onClick={() => verificationToken && statusMutation.mutate(verificationToken)}
      >
        다음
      </Button>
      {dialog === 'confirm' && (
        <ApplyConfirmModal
          name={name}
          phone={formatPhoneNumber(phone)}
          email={email}
          loading={createAccountMutation.isPending}
          onCancel={() => setDialog(null)}
          onConfirm={() =>
            verificationToken &&
            createAccountMutation.mutate({
              name: name.trim(),
              phone,
              email,
              password,
              privacyAgreed: isAgreed,
              verificationToken,
            })
          }
        />
      )}
      {dialog === 'inProgress' && (
        <Alert
          heading="이미 저장된 지원자 정보가 있습니다."
          body="최초 입력한 이메일로 로그인해주세요."
          onDimmerClick={() => setDialog(null)}
          actions={[
            { label: '닫기', variant: 'assistive', onClick: () => setDialog(null) },
            { label: '로그인하기', variant: 'primary', onClick: () => router.push('/recruit/history') },
          ]}
        />
      )}
      {dialog === 'submitted' && (
        <ApplyNoticeModal
          title="이미 지원서를 제출하셨어요."
          description="제출한 내용은 지원 내역에서 확인할 수 있어요."
          cancelLabel="닫기"
          confirmLabel="지원 내역 확인하기"
          onCancel={() => setDialog(null)}
          onConfirm={() => router.push('/recruit/history')}
        />
      )}
      {dialog === 'closed' && (
        <Alert
          heading="모집이 마감되었습니다."
          body="지원서 접수 기간이 지나 지원서를 작성할 수 없습니다."
          actions={[{ label: '확인', variant: 'primary', onClick: () => router.replace('/recruit') }]}
        />
      )}
      <ToastWrapper>
        <Toast {...toastProps} />
      </ToastWrapper>
    </Wrapper>
  );
};

export default IdentityStep;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 78px;
  width: 100%;

  ${media.xs} {
    gap: 52px;
  }
`;

const Fields = styled.div`
  display: flex;
  flex-direction: column;
  gap: 48px;
  width: 100%;

  ${media.xs} {
    gap: 42px;
  }
`;

const ApplyTextField = styled(TextField)`
  ${applyFieldHeadingCss}
`;

const Agreement = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 100%;
`;

const AgreementRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;

  ${media.xs} {
    gap: 8px;

    label {
      ${typographyCss(Typography.label1Normal.regular)}
    }
  }
`;

const DetailButton = styled.button`
  flex-shrink: 0;
  padding: 0;
  border: none;
  background: none;
  color: ${Label.alternative};
  text-decoration: underline;
  cursor: pointer;
  ${typographyCss(Typography.body2Normal.regular)}

  ${media.xs} {
    ${typographyCss(Typography.caption1.medium)}
  }
`;
