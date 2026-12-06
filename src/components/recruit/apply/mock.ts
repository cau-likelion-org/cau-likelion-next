// 지원서 작성 API 연동 전까지 사용하는 목업

export const MOCK_APPLY_END_AT = '2027-03-09T23:59:59+09:00';

const delay = () => new Promise((resolve) => setTimeout(resolve, 300));

// 업로드 실패 확인용: 파일 이름에 fail이 들어가면 실패로 응답한다
export const uploadApplyFile = async (file: File) => {
  await delay();
  if (file.name.includes('fail')) throw new Error('upload failed');
  return { fileName: file.name, size: file.size };
};

// 제출 실패 확인용: 오프라인이면 실패로 응답한다
export const submitApplication = async () => {
  await delay();
  if (!navigator.onLine) throw new Error('network error');
  return { submittedAt: new Date().toISOString() };
};

export const isApplyDeadlinePassed = () => Date.now() > new Date(MOCK_APPLY_END_AT).getTime();

export const GRADE_OPTIONS = ['1학년', '2학년', '3학년', '4학년', '5학년 이상'];
export const ENROLLMENT_STATUS_OPTIONS = ['재학', '휴학', '졸업 유예'];
export const REFERRAL_OPTIONS = ['멋사 중앙대 홈페이지', '인스타그램', '에브리타임', '지인 추천', '기타'];
export const PART_OPTIONS_MOCK = ['기획·디자인', '프론트엔드', '백엔드'];
export const MIN_INTERVIEW_SLOTS = 1;
