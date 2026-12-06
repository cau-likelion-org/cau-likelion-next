import styled from 'styled-components';

import Category from '@common/category/Category';
import Divider from '@common/divider/Divider';
import { Label, Orange } from '@utils/constant/color';
import { media } from '@utils/constant/breakpoint';
import { Typography, typographyCss } from '@utils/constant/typography';

export type ApplyStep = 'identity' | 'basic' | 'part';

const STEP_ITEMS: { key: ApplyStep; label: string }[] = [
  { key: 'identity', label: '0. 본인 확인' },
  { key: 'basic', label: '1. 기본 정보' },
  { key: 'part', label: '2. 파트별 문항' },
];

const getStepSection = (step: ApplyStep, part: string) => {
  if (step === 'identity') {
    return { title: '본인 확인', description: '지원 내역 확인과 결과 조회에 사용할 계정을 만들어주세요' };
  }
  if (step === 'basic') return { title: '기본 정보', description: '지원자의 기본 정보에 대해 알려주세요' };
  return { title: `${part} 파트 문항`, description: '1단계에서 선택한 파트의 문항이에요' };
};

export interface ApplyStepHeaderProps {
  step: ApplyStep;
  part: string;
}

const ApplyStepHeader = ({ step, part }: ApplyStepHeaderProps) => {
  const section = getStepSection(step, part);
  return (
    <>
      <Header>
        <PageTitle>지원서 작성</PageTitle>
        <StepCategory items={STEP_ITEMS} activeKey={step} size="xlarge" onChange={() => {}} />
      </Header>
      <SectionHeader>
        <SectionTitleGroup>
          <SectionTitle>{section.title}</SectionTitle>
          <SectionDescription>{section.description}</SectionDescription>
        </SectionTitleGroup>
        <Divider />
      </SectionHeader>
    </>
  );
};

export default ApplyStepHeader;

const Header = styled.div`
  display: flex;
  flex-direction: column;
  gap: 42px;
  width: 100%;

  ${media.xs} {
    gap: 22px;
  }
`;

const PageTitle = styled.h1`
  margin: 0;
  color: ${Orange.o500};
  text-align: center;
  ${typographyCss(Typography.display2.bold)}

  ${media.xs} {
    ${typographyCss(Typography.title2.bold)}
  }
`;

// 단계 표시용이라 칩을 눌러 이동하지 않고, 선택된 칩은 주황색으로 표시한다
const StepCategory = styled(Category)`
  & > button {
    cursor: default;
  }

  & > button[aria-selected='true'] {
    background-color: ${Orange.o500};
    font-weight: 600;
  }

  ${media.xs} {
    gap: 6px;

    & > button {
      padding: 6px 8px;
      border-radius: 8px;
      font-size: 14px;
      line-height: 1.429;
      letter-spacing: 0.203px;
    }

    & > button[aria-selected='true'] {
      font-weight: 500;
    }
  }
`;

const SectionHeader = styled.div`
  display: flex;
  flex-direction: column;
  gap: 32px;
  width: 100%;
`;

const SectionTitleGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const SectionTitle = styled.h2`
  margin: 0;
  color: ${Label.normal};
  ${typographyCss(Typography.title1.bold)}

  ${media.xs} {
    ${typographyCss(Typography.title2.bold)}
  }
`;

const SectionDescription = styled.p`
  margin: 0;
  color: ${Label.alternative};
  ${typographyCss(Typography.heading2.medium)}
`;
