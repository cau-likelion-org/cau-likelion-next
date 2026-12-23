import axios, { AxiosAdapter, AxiosError } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import useApplicantSessionStore from 'src/store/useApplicantSessionStore';
import {
  ApplicantResultResponse,
  checkStudentNumber,
  getLatestApplicantResult,
  submitApplication,
} from './recruitment';

vi.mock('src/lib/env', () => ({ env: { apiUrl: 'https://api.test' } }));

const result = (overrides: Partial<ApplicantResultResponse>): ApplicantResultResponse => ({
  stage: 'FINAL',
  roundName: '14기',
  status: 'PASS',
  message: '안내 문구',
  ...overrides,
});

describe('getLatestApplicantResult', () => {
  const originalAdapter = axios.defaults.adapter;
  const adapter = vi.fn<AxiosAdapter>();

  const respondWith = (responses: Record<string, ApplicantResultResponse>) =>
    adapter.mockImplementation((config) => {
      const data = responses[config.url ?? ''];
      return Promise.resolve({ data, status: 200, statusText: '', headers: {}, config });
    });
  const requestedUrls = () => adapter.mock.calls.map(([config]) => config.url);

  beforeEach(() => {
    axios.defaults.adapter = adapter;
  });

  afterEach(() => {
    axios.defaults.adapter = originalAdapter;
    adapter.mockReset();
  });

  it('최종 결과가 나왔으면 최종 결과를 돌려준다', async () => {
    respondWith({ 'https://api.test/api/recruitment/results/final': result({ status: 'FAIL' }) });

    await expect(getLatestApplicantResult('token')).resolves.toMatchObject({ stage: 'FINAL', status: 'FAIL' });
    expect(requestedUrls()).toEqual(['https://api.test/api/recruitment/results/final']);
  });

  it('면접 결과가 아직이면 서류 결과를 다시 조회한다', async () => {
    respondWith({
      'https://api.test/api/recruitment/results/final': result({ status: 'EVALUATING' }),
      'https://api.test/api/recruitment/results/document': result({ stage: 'DOCUMENT', status: 'PASS' }),
    });

    await expect(getLatestApplicantResult('token')).resolves.toMatchObject({ stage: 'DOCUMENT', status: 'PASS' });
    expect(adapter.mock.calls[1][0].headers.Authorization).toBe('Bearer token');
  });

  it('서류 평가 중이거나 서류 불합격이면 최종 결과 응답을 그대로 쓴다', async () => {
    respondWith({
      'https://api.test/api/recruitment/results/final': result({ stage: 'DOCUMENT', status: 'EVALUATING' }),
    });

    await expect(getLatestApplicantResult('token')).resolves.toMatchObject({ stage: 'DOCUMENT', status: 'EVALUATING' });
    expect(requestedUrls()).toHaveLength(1);
  });
});

describe('지원서 작성 API의 토큰 만료', () => {
  const originalAdapter = axios.defaults.adapter;
  const adapter = vi.fn<AxiosAdapter>();

  const respondWithStatus = (status: number) =>
    adapter.mockImplementation((config) =>
      Promise.reject(
        new AxiosError('failed', String(status), config, null, {
          data: null,
          status,
          statusText: '',
          headers: {},
          config,
        }),
      ),
    );

  beforeEach(() => {
    axios.defaults.adapter = adapter;
    useApplicantSessionStore.setState({ isExpired: false });
  });

  afterEach(() => {
    axios.defaults.adapter = originalAdapter;
    adapter.mockReset();
  });

  it('401을 받으면 세션을 만료 상태로 바꾸고 에러는 그대로 던진다', async () => {
    respondWithStatus(401);

    await expect(checkStudentNumber('token', '20241234')).rejects.toBeInstanceOf(AxiosError);
    expect(useApplicantSessionStore.getState().isExpired).toBe(true);
  });

  it('401이 아닌 에러는 만료로 보지 않는다', async () => {
    respondWithStatus(500);

    await expect(
      submitApplication('token', {
        roundPartId: 1,
        studentNumber: '20241234',
        department: '소프트웨어학부',
        grade: 'SECOND',
        semester: 3,
        enrollment: 'ENROLLED',
        capInfo: 'key',
        source: 'INSTAGRAM',
        interviewTimeIds: [],
        answers: [],
      }),
    ).rejects.toBeInstanceOf(AxiosError);
    expect(useApplicantSessionStore.getState().isExpired).toBe(false);
  });
});
