import axios, { InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it, vi } from 'vitest';

import { getAuthAxios } from './authAxios';
import { getApplicantPage } from './recruitmentAdmin';

vi.mock('./authAxios', () => ({ getAuthAxios: vi.fn() }));

const TOKEN = { access: 'access', refresh: 'refresh' };

describe('getApplicantPage', () => {
  it('여러 제출 상태는 같은 이름의 파라미터를 반복해 보낸다', async () => {
    let requested = '';
    const instance = axios.create({
      baseURL: 'https://api.test',
      adapter: async (config: InternalAxiosRequestConfig) => {
        requested = instance.getUri(config);
        return { data: { content: [] }, status: 200, statusText: 'OK', headers: {}, config };
      },
    });
    vi.mocked(getAuthAxios).mockReturnValue(instance as unknown as ReturnType<typeof getAuthAxios>);

    await getApplicantPage({ submitStatus: ['SUBMITTED', 'LATE_SUBMITTED'], result: 'DOCUMENT_PASS', page: 2 }, TOKEN);

    expect(requested).toBe(
      'https://api.test/api/recruitment/applicants?submitStatus=SUBMITTED&submitStatus=LATE_SUBMITTED&result=DOCUMENT_PASS&page=2',
    );
  });
});
