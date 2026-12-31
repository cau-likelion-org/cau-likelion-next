import styled from 'styled-components';

import { Black, Label } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

const COLLECTED_ITEMS = [
  {
    category: '본인확인',
    items: '이름, 전화번호, 이메일, 비밀번호',
    purpose: '지원자 계정 생성과 로그인, 이메일 인증, 중복 지원 확인, 제출·전형 결과 안내, 문의 응대',
  },
  {
    category: '기본 정보',
    items: '학번, 학과, 학년, 이수 학기, 학적, 지원 파트, 면접 가능 시간',
    purpose: '지원 자격과 중복 지원 확인, 서류 심사, 면접 일정 배정',
  },
  {
    category: '재학 정보 확인',
    items: '포탈 ‘내정보 수정’ 화면 캡처 이미지와 이미지에 표시된 정보(이름, 학번, 소속, 전공, 학년, 재학 상태 등)',
    purpose: '입력한 학적 정보의 사실 확인',
  },
  {
    category: '지원서',
    items: '파트별 문항 답변, 제출한 링크, 첨부 파일(포트폴리오 등)',
    purpose: '서류·면접 심사',
  },
  {
    category: '지원 경로',
    items: '모집을 알게 된 경로',
    purpose: '모집 홍보 효과 분석',
  },
  {
    category: '전형 과정에서 생성되는 정보',
    items: '지원서 작성 시작·제출 일시, 제출 상태, 면접 일시·장소, 서류·최종 결과',
    purpose: '지각 제출 확인, 전형 운영, 결과 안내',
  },
];

const RETENTION_PERIODS = [
  { target: '불합격자, 지원서를 제출하지 않은 지원자', period: '최종 결과 공개일로부터 3개월' },
  { target: '최종 합격자', period: '활동 연도의 12월 31일까지' },
];

export interface PrivacyConsentDetailProps {
  id: string;
}

const PrivacyConsentDetail = ({ id }: PrivacyConsentDetailProps) => {
  return (
    <Wrapper id={id}>
      <Heading>개인정보 수집·이용 동의</Heading>
      <Text>
        멋쟁이사자처럼 중앙대학교(이하 ‘중앙대 멋사’)는 아기사자 모집을 위해 아래와 같이 개인정보를 수집·이용합니다.
        내용을 확인한 뒤 동의해 주세요.
      </Text>
      <Heading>1. 수집 항목과 이용 목적</Heading>
      <Table>
        <colgroup>
          <col style={{ width: 85 }} />
          <col />
          <col />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">구분</th>
            <th scope="col">수집항목</th>
            <th scope="col">이용목적</th>
          </tr>
        </thead>
        <tbody>
          {COLLECTED_ITEMS.map(({ category, items, purpose }) => (
            <tr key={category}>
              <th scope="row">{category}</th>
              <td>{items}</td>
              <td>{purpose}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Text>비밀번호는 원래 값을 알 수 없도록 암호화해 저장합니다.</Text>
      <Text>
        캡처 이미지와 첨부 파일에 주민등록번호, 주소처럼 심사에 필요하지 않은 정보가 있으면 반드시 가리고 올려 주세요.
      </Text>
      <Heading>2. 보유 및 이용 기간</Heading>
      <Table>
        <colgroup>
          <col style={{ width: '44%' }} />
          <col />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">대상</th>
            <th scope="col">보유기간</th>
          </tr>
        </thead>
        <tbody>
          {RETENTION_PERIODS.map(({ target, period }) => (
            <tr key={target}>
              <th scope="row">{target}</th>
              <td>{period}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Text>기간이 지나면 지원자 계정, 지원서, 첨부 파일, 전형 결과를 지체 없이 파기합니다.</Text>
      <Text>
        지원자 수, 경쟁률, 학과·학년 분포처럼 개인을 알아볼 수 없는 통계는 다음 모집에 참고하기 위해 계속 보관합니다.
      </Text>
    </Wrapper>
  );
};

export default PrivacyConsentDetail;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  max-width: 511px;
  color: ${Label.normal};
  ${typographyCss(Typography.caption1.regular)}
`;

const Heading = styled.p`
  margin: 0;
  ${typographyCss(Typography.caption1.bold)}
`;

const Text = styled.p`
  margin: 0;
`;

const Table = styled.table`
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;

  th,
  td {
    padding: 6px;
    border: 1px solid ${Black.b30};
    text-align: left;
    vertical-align: top;
    font-weight: inherit;
  }

  thead th {
    background-color: ${Black.b30};
    color: ${Label.alternative};
  }

  tbody th {
    color: ${Label.neutral};
  }
`;
