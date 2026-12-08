import { useEffect, useId, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { useMutation, useQuery } from '@tanstack/react-query';

import Button from '@common/button/Button';
import ModalOverlay from '@common/modalOverlay/ModalOverlay';
import ListboxSelect from '@common/select/ListboxSelect';
import ScrollArea from '@common/scrollArea/ScrollArea';
import TextField from '@common/textField/TextField';
import { IcKakaotalk } from '@assets/svg';
import useFocusTrap from 'src/hooks/useFocusTrap';
import { getAvailableParts, subscribeRecruitment } from 'src/apis/recruitment';
import useRecruitModalStore from 'src/store/useRecruitModalStore';
import { excludeCommonPart } from '@utils/index';
import { EMAIL_REGEX, isUnfilled } from '@utils/validation';
import { BackgroundColor, Fill, Label } from '@utils/constant/color';
import { Typography, typographyCss } from '@utils/constant/typography';
import { media } from '@utils/constant/breakpoint';

const KAKAO_CHANNEL_URL = 'https://pf.kakao.com/_HMPxfG';

const RecruitNotifyModal = ({ onClose }: { onClose: () => void }) => {
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [email, setEmail] = useState('');
  const [showEmailError, setShowEmailError] = useState(false);
  const closeWithToast = useRecruitModalStore((state) => state.closeWithToast);
  const showToast = useRecruitModalStore((state) => state.showToast);

  const titleId = useId();
  const modalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(modalRef, onClose);

  const { data: availableParts, isError: isPartsError } = useQuery({
    queryKey: ['recruitment-available-parts'],
    queryFn: getAvailableParts,
  });
  useEffect(() => {
    if (isPartsError) showToast('negative', '파트 정보를 불러오지 못했습니다.\n잠시 후 다시 시도해 주세요.');
  }, [isPartsError, showToast]);
  const visibleParts = useMemo(() => excludeCommonPart(availableParts ?? []), [availableParts]);
  const departmentOptions = useMemo(() => visibleParts.map((part) => part.name), [visibleParts]);
  const selectedPart = useMemo(() => visibleParts.find((part) => part.name === department), [visibleParts, department]);

  const isEmailInvalid = showEmailError && !EMAIL_REGEX.test(email);
  const isValid = !isUnfilled(name) && !!selectedPart && !isUnfilled(email);

  const subscribeMutation = useMutation({
    mutationFn: subscribeRecruitment,
    onSuccess: () => {
      closeWithToast('positive', '사전 알림 신청이 완료되었습니다.');
    },
    onError: () => {
      closeWithToast('negative', '사전 알림 신청에 실패했습니다.\n잠시 후 다시 시도해 주세요.');
    },
  });

  const handleSubmit = () => {
    if (!isValid || !selectedPart) return;
    if (!EMAIL_REGEX.test(email)) {
      setShowEmailError(true);
      return;
    }
    subscribeMutation.mutate({ email, name, interestPartIds: [selectedPart.id] });
  };

  return (
    <ModalOverlay onDimmerClick={onClose}>
      <Modal ref={modalRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <InformationScroll>
          <Information>
            <Title id={titleId}>다음 기수 모집 알림받기</Title>
            <Subtitle>리크루팅 페이지가 열리면 가장 먼저 알려드릴게요.</Subtitle>
            <Row>
              <FieldWrapper>
                <TextField
                  heading="이름"
                  required
                  placeholder="이름 입력"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </FieldWrapper>
              <DepartmentSelect
                heading="관심파트"
                required
                placeholder="선택"
                value={department}
                options={departmentOptions}
                onChange={setDepartment}
              />
            </Row>
            <TextField
              type="email"
              heading="알림 받을 이메일"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              status={isEmailInvalid ? 'negative' : 'normal'}
              description={isEmailInvalid ? '이메일 형식이 맞지 않습니다.' : undefined}
            />
            <Promo>
              <PromoText>
                멋쟁이사자처럼 중앙대 공식 카카오톡 채널을
                <MobileBreak /> 추가하면
                <DesktopBreak /> 소식을 더 빠르게 받아볼 수 있어요.
              </PromoText>
              <Button
                variant="solid"
                color="assistive"
                size="medium"
                trailingIcon={<IcKakaotalk width={16} height={16} />}
                onClick={() => window.open(KAKAO_CHANNEL_URL, '_blank', 'noopener noreferrer')}
              >
                카카오톡 채널 바로가기
              </Button>
            </Promo>
          </Information>
        </InformationScroll>
        <Actions>
          <Consent>이메일을 통한 모집 알림 수신에 동의합니다. (필수)</Consent>
          <ActionRow>
            <Button variant="outlined" color="assistive" size="large" onClick={onClose}>
              취소
            </Button>
            <Button
              variant="solid"
              color="primary"
              size="large"
              disabled={!isValid}
              loading={subscribeMutation.isPending}
              onClick={handleSubmit}
            >
              알림 신청하기
            </Button>
          </ActionRow>
        </Actions>
      </Modal>
    </ModalOverlay>
  );
};

export default RecruitNotifyModal;

const Modal = styled.div`
  position: relative;
  width: 100%;
  max-width: 400px;
  display: flex;
  flex-direction: column;
  align-items: center;
  border-radius: 16px;
  background-color: ${BackgroundColor};
  overflow: hidden;
  outline: none;
  z-index: 10000;

  ${media.xs} {
    max-height: calc(100vh - 40px);
  }
`;

const InformationScroll = styled(ScrollArea)`
  width: 100%;
  flex: 1 1 auto;
`;

const Information = styled.div`
  width: 100%;
  padding: 28px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22px;
`;

const Title = styled.p`
  ${typographyCss(Typography.heading2.bold)}
  color: ${Label.normal};
  text-align: center;
  margin: 0;
`;

const Subtitle = styled.p`
  ${typographyCss(Typography.body2Normal.regular)}
  color: ${Label.alternative};
  text-align: center;
  word-break: keep-all;
  margin: 0;
`;

const Row = styled.div`
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 20px;

  ${media.xs} {
    flex-direction: column;
  }
`;

const FieldWrapper = styled.div`
  flex: 1 0 0;
  min-width: 0;

  ${media.xs} {
    flex: 0 0 auto;
    width: 100%;
  }
`;

const DepartmentSelect = styled(ListboxSelect)`
  flex: 1 0 0;
  min-width: 0;
  width: auto;

  ${media.xs} {
    flex: 0 0 auto;
    width: 100%;
  }
`;

const Actions = styled.div`
  width: 100%;
  padding: 0 28px 28px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
`;

const Consent = styled.p`
  ${typographyCss(Typography.label2.regular)}
  color: ${Label.alternative};
  text-align: center;
  word-break: keep-all;
  margin: 0;
`;

const ActionRow = styled.div`
  width: 100%;
  padding: 12px 0;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
`;

const Promo = styled.div`
  width: 100%;
  padding: 14px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  border-radius: 8px;
  background-color: ${Fill.subtle};
`;

const PromoText = styled.p`
  ${typographyCss(Typography.label2.regular)}
  color: ${Label.alternative};
  text-align: center;
  word-break: keep-all;
  text-wrap: pretty;
  margin: 0;
`;

const MobileBreak = styled.br`
  display: none;

  ${media.xs} {
    display: inline;
  }
`;

const DesktopBreak = styled.br`
  display: inline;

  ${media.xs} {
    display: none;
  }
`;
