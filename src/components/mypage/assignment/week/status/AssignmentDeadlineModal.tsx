import { useState } from 'react';
import styled from 'styled-components';

import Button from '@common/button/Button';
import ListboxSelect from '@common/select/ListboxSelect';
import Modal, { ModalActionArea, ModalInformation } from '@common/modal/Modal';
import Radio from '@common/radio/Radio';
import { AssignmentStaffSummary } from 'src/apis/assignment';
import DateTimeInput from '@common/dateTimeInput/DateTimeInput';
import { Label, BackgroundColor, Status } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';

export interface DeadlineTargetMember {
  memberId: number;
  memberName: string;
}

interface AssignmentDeadlineModalProps {
  assignments: AssignmentStaffSummary[];
  initialAssignmentId: number;
  members: DeadlineTargetMember[];
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (assignmentId: number, memberIds: number[], deadline: string) => void;
}

const AssignmentDeadlineModal = ({
  assignments,
  initialAssignmentId,
  members,
  submitting = false,
  onClose,
  onSubmit,
}: AssignmentDeadlineModalProps) => {
  const [assignmentId, setAssignmentId] = useState(initialAssignmentId);
  const [deadline, setDeadline] = useState('');
  const [memberIds, setMemberIds] = useState<number[]>([]);

  const toggleMember = (id: number) =>
    setMemberIds((prev) => (prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]));

  const selectedAssignment = assignments.find((assignment) => assignment.assignmentId === assignmentId);
  const titles = assignments.map((assignment) => assignment.title);

  const canSubmit = !!deadline && memberIds.length > 0 && !submitting;

  return (
    <Modal size="medium" maxWidth={502} ariaLabel="개별 마감일 변경" onClose={onClose}>
      <Information>
        <Field>
          <LargeHeading>
            과제<LargeRequired>*</LargeRequired>
          </LargeHeading>
          <ListboxSelect
            fullWidth
            ariaLabel="과제 선택"
            placeholder="과제 선택"
            value={selectedAssignment?.title ?? ''}
            options={titles}
            onChange={(title) => {
              const next = assignments.find((assignment) => assignment.title === title);
              if (next) setAssignmentId(next.assignmentId);
            }}
          />
        </Field>

        <DateRow>
          <Field>
            <Heading>기존 마감일</Heading>
            <DateTimeInput value={selectedAssignment?.endDate ?? ''} placeholder="" readOnly />
          </Field>

          <Field>
            <Heading>
              변경 마감일<Required>*</Required>
            </Heading>
            <DateTimeInput aria-label="변경 마감일" value={deadline} onChange={setDeadline} />
          </Field>
        </DateRow>

        <Field>
          <Heading>
            변경 대상<Required>*</Required>
          </Heading>
          <MemberGrid role="group" aria-label="변경 대상">
            {members.map((member) => (
              <MemberRadio
                key={member.memberId}
                multiple
                label={member.memberName}
                checked={memberIds.includes(member.memberId)}
                onChange={() => toggleMember(member.memberId)}
              />
            ))}
          </MemberGrid>
        </Field>
      </Information>

      <ModalActionArea>
        <Button variant="outlined" color="assistive" size="large" onClick={onClose}>
          취소
        </Button>
        <Button size="large" disabled={!canSubmit} onClick={() => onSubmit(assignmentId, memberIds, deadline)}>
          변경하기
        </Button>
      </ModalActionArea>
    </Modal>
  );
};

export default AssignmentDeadlineModal;

const Information = styled(ModalInformation)`
  && {
    gap: 42px;
  }
`;

const Field = styled.div`
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 8px;
`;

const LargeHeading = styled.p`
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  color: ${Label.neutral};
  ${typographyCss(Typography.title3.bold)}
`;

const LargeRequired = styled.span`
  color: ${Status.negative};
  ${typographyCss(Typography.title3.bold)}
`;

const Heading = styled.p`
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  color: ${Label.neutral};
  ${typographyCss(Typography.label1Normal.bold)}
`;

const Required = styled.span`
  color: ${Status.negative};
  ${typographyCss(Typography.label1Normal.medium)}
`;

const DateRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 20px;
`;

const MemberGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding: 8px 0;
`;

const MemberRadio = styled(Radio)`
  padding: 6px;
`;
