import styled from 'styled-components';

import { ApplicantResultResponse } from 'src/apis/recruitment';
import { Label, Orange } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

const HIGHLIGHT_WORDS = ['최종 합격', '합격'];

export interface RecruitResultMessageProps {
  result: ApplicantResultResponse;
}

// 합격 안내에서는 문구에 처음 나오는 '최종 합격'이나 '합격'을 강조한다
const getMessage = ({ status, message }: ApplicantResultResponse) => {
  const word = status === 'PASS' && HIGHLIGHT_WORDS.find((item) => message.includes(item));
  if (!word) return message;
  const index = message.indexOf(word);
  return (
    <>
      {message.slice(0, index)}
      <Highlight>{word}</Highlight>
      {message.slice(index + word.length)}
    </>
  );
};

const RecruitResultMessage = ({ result }: RecruitResultMessageProps) => (
  <Box>
    <Message>{getMessage(result)}</Message>
  </Box>
);

export default RecruitResultMessage;

const Box = styled.div`
  padding: 24px 18px;
  border: 4px solid ${Orange.o100};
  border-radius: 16px;
  background-color: ${Orange.o50};
`;

const Message = styled.p`
  margin: 0;
  white-space: pre-line;
  word-break: keep-all;
  text-align: center;
  color: ${Label.strong};
  ${typographyCss(Typography.body1Normal.medium)}
`;

const Highlight = styled.strong`
  color: ${Orange.o500};
  font-weight: 600;
`;
