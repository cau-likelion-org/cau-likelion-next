import axios, { AxiosAdapter, AxiosError, AxiosHeaders } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApplicantResultResponse, getLatestApplicantResult, isApplicantUnauthorizedError } from './recruitment';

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

describe('isApplicantUnauthorizedError', () => {
  const errorWithStatus = (status: number) =>
    new AxiosError('failed', String(status), undefined, null, {
      data: null,
      status,
      statusText: '',
      headers: {},
      config: { headers: new AxiosHeaders() },
    });

  it('401 응답만 지원자 토큰이 유효하지 않은 것으로 본다', () => {
    expect(isApplicantUnauthorizedError(errorWithStatus(401))).toBe(true);
    expect(isApplicantUnauthorizedError(errorWithStatus(403))).toBe(false);
    expect(isApplicantUnauthorizedError(errorWithStatus(500))).toBe(false);
  });

  it('응답이 없는 네트워크 오류는 401로 보지 않는다', () => {
    expect(isApplicantUnauthorizedError(new AxiosError('Network Error'))).toBe(false);
    expect(isApplicantUnauthorizedError(new Error('failed'))).toBe(false);
  });
});
