import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';

import {
  comparePartNames,
  comparePartThenName,
  excludeCommonPart,
  formatFileSize,
  getFileNameFromUrl,
  getServerErrorCode,
  getServerMessage,
  invertRecord,
  toGenerationOptions,
} from './index';

const axiosErrorWith = (data: unknown) =>
  new AxiosError('요청 실패', undefined, undefined, undefined, {
    data,
    status: 400,
    statusText: 'Bad Request',
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

describe('getServerErrorCode', () => {
  it('응답 본문의 code 필드를 돌려준다', () => {
    expect(getServerErrorCode(axiosErrorWith({ code: 'RECRUITMENT_LOGIN_FAILED' }))).toBe('RECRUITMENT_LOGIN_FAILED');
  });

  it('code가 없거나 axios 에러가 아니면 undefined를 돌려준다', () => {
    expect(getServerErrorCode(axiosErrorWith('실패'))).toBeUndefined();
    expect(getServerErrorCode(axiosErrorWith({ code: 400 }))).toBeUndefined();
    expect(getServerErrorCode(new Error('네트워크 오류'))).toBeUndefined();
  });
});

describe('getServerMessage', () => {
  it('응답 본문이 문자열이면 앞뒤 공백을 제거해 돌려준다', () => {
    expect(getServerMessage(axiosErrorWith('  이미 제출했습니다  '))).toBe('이미 제출했습니다');
  });

  it('응답 본문의 message 필드를 돌려준다', () => {
    expect(getServerMessage(axiosErrorWith({ message: '마감이 지났습니다' }))).toBe('마감이 지났습니다');
  });

  it('보여줄 메시지가 없으면 undefined를 돌려준다', () => {
    expect(getServerMessage(axiosErrorWith(''))).toBeUndefined();
    expect(getServerMessage(axiosErrorWith({ message: '   ' }))).toBeUndefined();
    expect(getServerMessage(axiosErrorWith({ message: 123 }))).toBeUndefined();
    expect(getServerMessage(axiosErrorWith(undefined))).toBeUndefined();
  });

  it('axios 에러가 아니면 undefined를 돌려준다', () => {
    expect(getServerMessage(new Error('네트워크 오류'))).toBeUndefined();
  });
});

describe('invertRecord', () => {
  it('키와 값을 뒤바꾼 객체를 만든다', () => {
    expect(invertRecord({ PASS: '합격', FAIL: '불합격' })).toEqual({ 합격: 'PASS', 불합격: 'FAIL' });
  });
});

describe('formatFileSize', () => {
  it('1MB 미만은 KB로 반올림해 표시하고 0KB로 내려가지 않는다', () => {
    expect(formatFileSize(500)).toBe('1KB');
    expect(formatFileSize(512 * 1024)).toBe('512KB');
  });

  it('1MB 이상은 MB로 소수점 한 자리까지 표시한다', () => {
    expect(formatFileSize(1024 * 1024)).toBe('1MB');
    expect(formatFileSize(2.34 * 1024 * 1024)).toBe('2.3MB');
    expect(formatFileSize(30 * 1024 * 1024)).toBe('30MB');
  });
});

describe('excludeCommonPart', () => {
  it('"공통" 파트만 제외한다', () => {
    const parts = [{ name: '기획' }, { name: '공통' }, { name: '프론트엔드' }];
    expect(excludeCommonPart(parts)).toEqual([{ name: '기획' }, { name: '프론트엔드' }]);
  });
});

describe('comparePartThenName', () => {
  it('파트 순서로 먼저 정렬하고, 같은 파트 안에서는 이름 가나다순으로 정렬한다', () => {
    const members = [
      { partName: '백엔드', name: '가나' },
      { partName: '기획·디자인', name: '하늘' },
      { partName: '백엔드', name: '가가' },
      { partName: '프론트엔드', name: '다라' },
      { partName: '기획·디자인', name: '나무' },
    ];
    expect([...members].sort(comparePartThenName)).toEqual([
      { partName: '기획·디자인', name: '나무' },
      { partName: '기획·디자인', name: '하늘' },
      { partName: '프론트엔드', name: '다라' },
      { partName: '백엔드', name: '가가' },
      { partName: '백엔드', name: '가나' },
    ]);
  });

  it('파트가 없는 회원은 맨 뒤에 둔다', () => {
    const members = [
      { partName: null, name: '가' },
      { partName: '백엔드', name: '하' },
    ];
    expect([...members].sort(comparePartThenName).map((member) => member.name)).toEqual(['하', '가']);
  });
});

describe('comparePartNames', () => {
  it('공통 → 기획 → 디자인 → 프론트 → 백엔드 순서로 정렬한다', () => {
    expect(['백엔드', '프론트엔드', '공통', '기획디자인'].sort(comparePartNames)).toEqual([
      '공통',
      '기획디자인',
      '프론트엔드',
      '백엔드',
    ]);
  });

  it('이름에 단어가 들어 있으면 표기가 달라도 같은 순서로 본다', () => {
    expect(['백엔드 개발', '기획·디자인', '프론트'].sort(comparePartNames)).toEqual([
      '기획·디자인',
      '프론트',
      '백엔드 개발',
    ]);
  });

  it('규칙에 없는 파트는 맨 뒤에 두고 서로의 순서는 유지한다', () => {
    expect(['AI', '백엔드', '기타', '기획디자인'].sort(comparePartNames)).toEqual([
      '기획디자인',
      '백엔드',
      'AI',
      '기타',
    ]);
  });
});

describe('toGenerationOptions', () => {
  it('중복을 빼고 최신 기수부터 14기 형식으로 만든다', () => {
    expect(toGenerationOptions([13, 14, 13, 12])).toEqual(['14기', '13기', '12기']);
  });

  it('문자열 기수도 받고 빈 값은 뺀다', () => {
    expect(toGenerationOptions(['12', '', '14'])).toEqual(['14기', '12기']);
  });
});

describe('getFileNameFromUrl', () => {
  it('URL 마지막 경로를 디코딩해 파일 이름으로 쓴다', () => {
    expect(getFileNameFromUrl('https://cdn.example.com/roadmap/%EB%A1%9C%EB%93%9C%EB%A7%B5.png')).toBe('로드맵.png');
  });

  it('쿼리와 해시는 파일 이름에서 뺀다', () => {
    expect(getFileNameFromUrl('https://cdn.example.com/files/portfolio.pdf?X-Amz-Expires=300#page=2')).toBe(
      'portfolio.pdf',
    );
  });

  it('디코딩할 수 없는 이름은 원래 경로 조각을 그대로 쓴다', () => {
    expect(getFileNameFromUrl('https://cdn.example.com/files/100%.png')).toBe('100%.png');
  });

  it('마지막 경로가 비어 있으면 URL 전체를 쓴다', () => {
    expect(getFileNameFromUrl('https://cdn.example.com/files/')).toBe('https://cdn.example.com/files/');
  });
});
