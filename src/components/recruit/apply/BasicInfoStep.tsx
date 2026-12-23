import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import styled from 'styled-components';

import Alert from '@common/alert/Alert';
import Button from '@common/button/Button';
import EmptyState from '@common/emptyState/EmptyState';
import { FieldDescription } from '@common/fieldStatus/FieldStatus';
import Textarea from '@common/textarea/Textarea';
import TextField from '@common/textField/TextField';
import LoadingArea from '@common/loading/LoadingArea';
import InterviewTimeGrid, { InterviewSchedule } from '@common/interviewTimeGrid/InterviewTimeGrid';
import useShowFieldErrors from 'src/hooks/useShowFieldErrors';
import useApplicantSessionStore from 'src/store/useApplicantSessionStore';
import {
  APPLY_FORM_OPTIONS_QUERY_KEY,
  ApplicantProfile,
  ApplicationBasicRequest,
  INTERVIEW_TIMES_QUERY_KEY,
  checkStudentNumber,
  getApplyFormOptions,
  getInterviewTimes,
  isApplicantUnauthorizedError,
  uploadApplicantFile,
} from 'src/apis/recruitment';
import { comparePartNames } from '@utils/index';
import { ApplyBasicDraft } from '@utils/applyDraft';
import { toInterviewSchedule } from '@utils/interviewTimes';
import { formatPhoneNumber, isUnfilled } from '@utils/validation';
import { Label } from '@utils/constant/color';

import ApplyFieldHeading from './ApplyFieldHeading';
import ApplyFileField from './ApplyFileField';
import ApplySelect from './ApplySelect';
import PortalExampleLink from './PortalExampleLink';
import UploadLimitAlert, { isUploadLimitError } from './UploadLimitAlert';
import { applyFieldHeadingCss } from './applyFieldStyle';
import { FORMAT_MESSAGE, REQUIRED_MESSAGE, toFieldStatus } from './validation';

const STUDENT_ID_LENGTH = 8;
const MIN_INTERVIEW_SLOTS = 1;
const PORTAL_IMAGE_TYPES = ['image/jpeg', 'image/png'];
const PORTAL_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

const getPortalImageError = (file: File) => {
  if (!PORTAL_IMAGE_TYPES.includes(file.type)) return 'JPG·JPEG·PNG 파일만 올릴 수 있습니다.';
  if (file.size > PORTAL_IMAGE_MAX_BYTES) return '5MB 이하 파일만 올릴 수 있습니다.';
  return undefined;
};

const UPLOAD_ERROR_MESSAGE = '업로드에 실패했습니다. 다시 시도해 주세요.';

const toDigits = (value: string, maxLength: number) => value.replace(/\D/g, '').slice(0, maxLength);

// 저장 후 선택지가 바뀌었을 수 있어, 지금 선택지에 없는 값은 버린다
const pickOption = (value: string | undefined, options: string[]) => (value && options.includes(value) ? value : '');

export interface BasicInfoStepProps {
  applicant: ApplicantProfile;
  accessToken: string;
  // 2단계에 작성한 내용이 있으면 파트를 바꿀 때 초기화 확인을 받는다
  hasPartAnswers: boolean;
  initialValues?: ApplyBasicDraft;
  onPartReset: () => void;
  onValuesChange: (values: ApplyBasicDraft, hasPortalImage: boolean) => void;
  onNext: (part: string, request: ApplicationBasicRequest) => void;
}

// 선택지는 화면에 보이는 문구로 들고 있다가, 제출 직전에 서버 값으로 바꾼다
export interface BasicInfoValues {
  part: string;
  studentNumber: string;
  department: string;
  grade: string;
  semester: number;
  enrollment: string;
  capInfo: string;
  source: string;
  interviewTimeIds: number[];
}

interface BasicInfoFormProps extends Omit<BasicInfoStepProps, 'onNext'> {
  onNext: (values: BasicInfoValues) => void;
  options: Record<'grades' | 'enrollments' | 'sources' | 'parts', string[]>;
  interviewSchedule: InterviewSchedule;
  // 서버에 등록된 면접 칸만 고를 수 있다
  interviewSlotIds: Record<string, number>;
}

const BasicInfoForm = ({
  applicant,
  accessToken,
  hasPartAnswers,
  initialValues,
  onPartReset,
  onValuesChange,
  onNext,
  options,
  interviewSchedule,
  interviewSlotIds,
}: BasicInfoFormProps) => {
  const [studentId, setStudentId] = useState(initialValues?.studentId ?? '');
  const [isStudentIdTouched, setIsStudentIdTouched] = useState(false);
  const [duplicateStudentId, setDuplicateStudentId] = useState<string>();
  const [checkFailedStudentId, setCheckFailedStudentId] = useState<string>();
  const [major, setMajor] = useState(initialValues?.major ?? '');
  const [grade, setGrade] = useState(() => pickOption(initialValues?.grade, options.grades));
  const [semester, setSemester] = useState(initialValues?.semester ?? '');
  const [enrollmentStatus, setEnrollmentStatus] = useState(() =>
    pickOption(initialValues?.enrollmentStatus, options.enrollments),
  );
  const [portalImage, setPortalImage] = useState<{ file: File; key: string } | null>(null);
  const [portalImageError, setPortalImageError] = useState<string>();
  const [isUploadLimitOpen, setIsUploadLimitOpen] = useState(false);
  const [referral, setReferral] = useState(() => pickOption(initialValues?.referral, options.sources));
  const [part, setPart] = useState(() => pickOption(initialValues?.part, options.parts));
  const [pendingPart, setPendingPart] = useState<string>();
  const [interviewSlots, setInterviewSlots] = useState<string[]>(() =>
    (initialValues?.interviewSlots ?? []).filter((slot) => slot in interviewSlotIds),
  );

  useEffect(() => {
    onValuesChange(
      { studentId, major, grade, semester, enrollmentStatus, referral, part, interviewSlots },
      !!portalImage,
    );
  }, [
    studentId,
    major,
    grade,
    semester,
    enrollmentStatus,
    referral,
    part,
    interviewSlots,
    portalImage,
    onValuesChange,
  ]);
  const rootRef = useRef<HTMLDivElement>(null);
  const { showErrors, validate } = useShowFieldErrors(rootRef);

  const requiredError = (isEmpty: boolean) => (showErrors && isEmpty ? REQUIRED_MESSAGE : undefined);

  const getStudentIdError = () => {
    if (isUnfilled(studentId)) return requiredError(true);
    if ((isStudentIdTouched || showErrors) && studentId.length !== STUDENT_ID_LENGTH) return FORMAT_MESSAGE;
    if (studentId === duplicateStudentId) return '이미 지원 내역이 있는 학번입니다.';
    if (studentId === checkFailedStudentId) return '학번 인증에 실패했습니다. 다시 시도해 주세요.';
    return undefined;
  };

  const errors = {
    studentId: getStudentIdError(),
    major: requiredError(isUnfilled(major)),
    grade: requiredError(!grade),
    semester: requiredError(isUnfilled(semester)),
    enrollmentStatus: requiredError(!enrollmentStatus),
    portalImage: portalImageError ?? requiredError(!portalImage),
    referral: requiredError(!referral),
    part: requiredError(!part),
    interviewSlots: requiredError(interviewSlots.length < MIN_INTERVIEW_SLOTS),
  };

  const expireSession = useApplicantSessionStore((state) => state.expireSession);

  const duplicateCheckMutation = useMutation({
    mutationFn: (checkedStudentId: string) => checkStudentNumber(accessToken, checkedStudentId),
    networkMode: 'always',
    onSuccess: ({ exists }, checkedStudentId) => {
      setCheckFailedStudentId(undefined);
      if (!exists && portalImage) {
        return onNext({
          part,
          studentNumber: checkedStudentId,
          department: major.trim(),
          grade,
          semester: Number(semester),
          enrollment: enrollmentStatus,
          capInfo: portalImage.key,
          source: referral,
          interviewTimeIds: interviewSlots.map((slot) => interviewSlotIds[slot]),
        });
      }
      setDuplicateStudentId(checkedStudentId);
      // 중복 오류는 학번 칸에 표시되므로 그 위치로 스크롤한다
      validate(true);
    },
    onError: (error, checkedStudentId) => {
      if (isApplicantUnauthorizedError(error)) return expireSession();
      setCheckFailedStudentId(checkedStudentId);
      validate(true);
    },
  });

  const portalUploadMutation = useMutation({
    mutationFn: (file: File) => uploadApplicantFile(accessToken, 'CAPTURE', file),
    networkMode: 'always',
    onSuccess: (key, file) => setPortalImage({ file, key }),
    onError: (error) => {
      if (isApplicantUnauthorizedError(error)) return expireSession();
      if (isUploadLimitError(error)) return setIsUploadLimitOpen(true);
      setPortalImageError(UPLOAD_ERROR_MESSAGE);
    },
  });

  const changePortalImage = (file: File) => {
    const error = getPortalImageError(file);
    setPortalImageError(error);
    setPortalImage(null);
    if (!error) portalUploadMutation.mutate(file);
  };

  const changePart = (nextPart: string) => {
    if (hasPartAnswers && nextPart !== part) return setPendingPart(nextPart);
    setPart(nextPart);
  };

  const confirmPartChange = () => {
    if (pendingPart) setPart(pendingPart);
    setPendingPart(undefined);
    onPartReset();
  };

  const toggleInterviewSlot = (slot: string) =>
    slot in interviewSlotIds &&
    setInterviewSlots((prev) => (prev.includes(slot) ? prev.filter((item) => item !== slot) : [...prev, slot]));

  const isValid =
    studentId.length === STUDENT_ID_LENGTH &&
    !isUnfilled(major) &&
    !!grade &&
    !isUnfilled(semester) &&
    !!enrollmentStatus &&
    !!portalImage &&
    !!referral &&
    !!part &&
    interviewSlots.length >= MIN_INTERVIEW_SLOTS;

  // 형식 검증을 통과하면 학번 중복을 확인한 뒤 2단계로 넘어간다
  const submit = () => {
    if (!validate(!isValid)) return;
    duplicateCheckMutation.mutate(studentId);
  };

  return (
    <Wrapper ref={rootRef}>
      <Fields>
        <ProfileGroup>
          <ProfileField heading="이름" value={applicant.name} disabled />
          <ProfileField heading="전화번호" value={formatPhoneNumber(applicant.phone)} disabled />
          <ProfileField
            heading="이메일"
            value={applicant.email}
            disabled
            caption="본인 확인 단계에서 입력한 정보는 수정할 수 없습니다."
          />
        </ProfileGroup>
        <ApplyTextarea
          heading="학번"
          required
          inputMode="numeric"
          placeholder="숫자 8자리"
          value={studentId}
          status={toFieldStatus(errors.studentId)}
          description={errors.studentId}
          onChange={(event) => setStudentId(toDigits(event.target.value, STUDENT_ID_LENGTH))}
          onBlur={() => setIsStudentIdTouched(true)}
        />
        <ApplyTextarea
          heading="학과"
          required
          placeholder="ex) 교육학과"
          value={major}
          status={toFieldStatus(errors.major)}
          description={errors.major}
          onChange={(event) => setMajor(event.target.value.replace(/\n/g, ''))}
        />
        <ApplySelect
          heading="학년"
          options={options.grades}
          value={grade}
          status={toFieldStatus(errors.grade)}
          caption="3월 기준으로 선택해주세요."
          description={errors.grade}
          onChange={setGrade}
        />
        <ApplyTextarea
          heading="이수 학기"
          required
          inputMode="numeric"
          placeholder="숫자만 입력해 주세요"
          value={semester}
          status={toFieldStatus(errors.semester)}
          description={errors.semester}
          onChange={(event) => setSemester(toDigits(event.target.value, 2))}
        />
        <ApplySelect
          heading="학적"
          options={options.enrollments}
          value={enrollmentStatus}
          status={toFieldStatus(errors.enrollmentStatus)}
          caption="3월 기준으로 선택해주세요."
          description={errors.enrollmentStatus}
          onChange={setEnrollmentStatus}
        />
        <ApplyFileField
          heading="포탈 내정보수정 캡처"
          required
          headingTrailing={<PortalExampleLink />}
          placeholder="파일을 선택해 주세요. (JPG·JPEG·PNG, 5MB 이하)"
          accept=".jpg,.jpeg,.png"
          file={portalImage?.file}
          loading={portalUploadMutation.isPending}
          caption="필요한 영역 외 개인정보는 가려주세요."
          error={errors.portalImage}
          onSelect={changePortalImage}
          onRemove={() => setPortalImage(null)}
        />
        <ApplySelect
          heading="지원 경로"
          options={options.sources}
          value={referral}
          status={toFieldStatus(errors.referral)}
          description={errors.referral}
          onChange={setReferral}
        />
        <ApplySelect
          heading="지원 파트"
          options={options.parts}
          value={part}
          status={toFieldStatus(errors.part)}
          description={errors.part}
          onChange={changePart}
        />
        <Field aria-invalid={!!errors.interviewSlots} tabIndex={-1}>
          <ApplyFieldHeading title="면접 가능 시간" required />
          <InterviewTimeGrid
            schedule={interviewSchedule}
            selectedSlots={interviewSlots}
            onToggleSlot={toggleInterviewSlot}
          />
          <FieldDescription $status={toFieldStatus(errors.interviewSlots)}>
            {errors.interviewSlots ?? '가능한 시간을 모두 선택해 주세요.'}
          </FieldDescription>
        </Field>
      </Fields>
      <Actions>
        <Button loading={duplicateCheckMutation.isPending} onClick={submit}>
          다음
        </Button>
      </Actions>
      {isUploadLimitOpen && <UploadLimitAlert onClose={() => setIsUploadLimitOpen(false)} />}
      {pendingPart && (
        <Alert
          heading={'파트를 변경하면 작성한 2단계 내용이\n모두 초기화됩니다.'}
          onDimmerClick={() => setPendingPart(undefined)}
          actions={[
            { label: '취소', variant: 'assistive', onClick: () => setPendingPart(undefined) },
            { label: '변경', variant: 'primary', onClick: confirmPartChange },
          ]}
        />
      )}
    </Wrapper>
  );
};

const toLabels = (items: { label: string }[]) => items.map(({ label }) => label);

const BasicInfoStep = (props: BasicInfoStepProps) => {
  const formOptionsQuery = useQuery({ queryKey: APPLY_FORM_OPTIONS_QUERY_KEY, queryFn: getApplyFormOptions });
  const interviewQuery = useQuery({
    queryKey: INTERVIEW_TIMES_QUERY_KEY,
    queryFn: getInterviewTimes,
    select: toInterviewSchedule,
  });

  if (formOptionsQuery.isPending || interviewQuery.isPending) {
    return <LoadingArea minHeight={300} />;
  }
  if (formOptionsQuery.isError || interviewQuery.isError) return <EmptyState variant="error" />;

  const { grades, enrollments, sources, parts } = formOptionsQuery.data;
  return (
    <BasicInfoForm
      {...props}
      onNext={({ part, grade, enrollment, source, ...values }) => {
        const roundPart = parts.find((item) => item.part === part);
        const toValue = (items: { value: string; label: string }[], label: string) =>
          items.find((item) => item.label === label)?.value ?? label;
        if (!roundPart) return;
        props.onNext(part, {
          ...values,
          roundPartId: roundPart.id,
          grade: toValue(grades, grade),
          enrollment: toValue(enrollments, enrollment),
          source: toValue(sources, source),
        });
      }}
      options={{
        grades: toLabels(grades),
        enrollments: toLabels(enrollments),
        sources: toLabels(sources),
        parts: parts.map(({ part }) => part).sort(comparePartNames),
      }}
      interviewSchedule={interviewQuery.data.schedule}
      interviewSlotIds={interviewQuery.data.slotIds}
    />
  );
};

export default BasicInfoStep;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 78px;
  width: 100%;
`;

const Fields = styled.div`
  display: flex;
  flex-direction: column;
  gap: 48px;
  width: 100%;
`;

const ProfileGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 100%;
`;

const ApplyTextarea = styled(Textarea)`
  ${applyFieldHeadingCss}
`;

const ProfileField = styled(TextField)`
  ${applyFieldHeadingCss}

  input:disabled {
    color: ${Label.alternative};
    -webkit-text-fill-color: ${Label.alternative};
    cursor: default;
  }
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  outline: none;
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: 100%;
`;
