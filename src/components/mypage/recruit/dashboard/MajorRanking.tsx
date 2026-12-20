import { useState } from 'react';
import styled from 'styled-components';

import Modal, { ModalActionArea, ModalInformation, ModalTitle } from '@common/modal/Modal';
import TextSelect from '@common/select/TextSelect';
import TextButton from '@common/textButton/TextButton';
import { DepartmentRate } from 'src/apis/recruitmentAdmin';
import { IcChevronRight } from '@assets/svg';
import { comparePartNames } from '@utils/index';
import { BackgroundWhite, Label } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

import { Caption } from './DistributionPieChart';

const TOP_COUNT = 3;

const toRateLabel = (rate: number | null) => `${Number((rate ?? 0).toFixed(1))}%`;
const ALL_PARTS = '전체';

export interface MajorRankingProps {
  majors: DepartmentRate[];
  majorsByPart: Record<string, DepartmentRate[]>;
}

const MajorRanking = ({ majors, majorsByPart }: MajorRankingProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [part, setPart] = useState(ALL_PARTS);
  const topRows = Array.from({ length: TOP_COUNT }, (_, index) => majors[index] ?? { name: '-', rate: 0 });
  const modalRows = part === ALL_PARTS ? majors : (majorsByPart[part] ?? []);

  return (
    <Wrapper>
      <Box>
        {topRows.map((row, index) => (
          <Row key={`${row.name}-${index}`}>
            <Rank>{index + 1}</Rank>
            <Name title={row.name}>{row.name}</Name>
            <Count>{toRateLabel(row.rate)}</Count>
          </Row>
        ))}
        <More>
          <TextButton
            size="small"
            disabled={majors.length === 0}
            trailingIcon={<IcChevronRight />}
            onClick={() => setIsModalOpen(true)}
          >
            더보기
          </TextButton>
        </More>
      </Box>
      <Caption>학과</Caption>
      {isModalOpen && (
        <RankingModal ariaLabel="지원자 분포 학과 순위" onClose={() => setIsModalOpen(false)}>
          <Information>
            <ModalHeader>
              <ModalTitle>지원자 분포 학과 순위</ModalTitle>
              <TextSelect
                ariaLabel="파트"
                options={[ALL_PARTS, ...Object.keys(majorsByPart).sort(comparePartNames)]}
                value={part}
                onChange={setPart}
              />
            </ModalHeader>
            <ModalRows>
              {modalRows.map((row, index) => (
                <ModalRow key={row.name}>
                  <Rank>{index + 1}</Rank>
                  <ModalName title={row.name}>{row.name}</ModalName>
                  <ModalCount>{toRateLabel(row.rate)}</ModalCount>
                </ModalRow>
              ))}
            </ModalRows>
          </Information>
          <ModalActionArea>
            <TextButton color="primary" onClick={() => setIsModalOpen(false)}>
              닫기
            </TextButton>
          </ModalActionArea>
        </RankingModal>
      )}
    </Wrapper>
  );
};

export default MajorRanking;

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: 16px;
  width: 261.33px;
  height: 286.67px;
`;

const Box = styled.div`
  display: flex;
  flex: 1 0 0;
  flex-direction: column;
  gap: 16px;
  padding: 14px 16px;
  border-radius: 16px;
  background-color: ${BackgroundWhite.tertiary};
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  color: ${Label.strong};
  ${typographyCss(Typography.heading2.medium)}
`;

const Rank = styled.span`
  flex-shrink: 0;
  width: 28px;
  text-align: center;
`;

const Name = styled.span`
  flex: 1 0 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Count = styled.span`
  flex-shrink: 0;
  min-width: 50px;
  text-align: right;
  ${typographyCss(Typography.heading2.bold)}
`;

const More = styled.div`
  display: flex;
  flex: 1 0 0;
  align-items: flex-end;
  justify-content: flex-end;
  padding-bottom: 12px;
`;

const RankingModal = styled(Modal)`
  && {
    width: 340px;
    min-width: 0;
    max-width: calc(100vw - 40px);
    border-radius: 16px;
  }
`;

const Information = styled(ModalInformation)`
  && {
    gap: 20px;
    padding: 28px;
  }
`;

const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;

  ${ModalTitle} {
    ${typographyCss(Typography.headline1.bold)}
  }
`;

const ModalRows = styled.ol`
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 432px;
  overflow-y: auto;
  margin: 0;
  padding: 0;
  list-style: none;
  color: ${Label.strong};
  opacity: 0.8;
`;

const ModalRow = styled.li`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  ${typographyCss(Typography.body2Normal.medium)}
`;

const ModalName = styled(Name)`
  flex: 0 1 140px;
  margin-right: auto;
`;

const ModalCount = styled.span`
  flex-shrink: 0;
  min-width: 50px;
  text-align: right;
  ${typographyCss(Typography.body2Normal.bold)}
`;
