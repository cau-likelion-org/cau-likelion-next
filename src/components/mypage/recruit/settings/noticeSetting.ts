import { FaqItem } from '@mypage/FaqCardList';

export interface RecruitScheduleField {
  key: string;
  label: string;
  date: string;
  time: string;
  caption?: string;
  disallowPast?: boolean;
}

export interface RecruitScheduleItem {
  key: string;
  title: string;
  fields: RecruitScheduleField[];
  isVisible: boolean;
}

export interface RecruitNoticeSetting {
  schedules: RecruitScheduleItem[];
  faqs: FaqItem[];
}

const emptyField = (key: string, label: string, caption?: string): RecruitScheduleField => ({
  key,
  label,
  date: '',
  time: '',
  caption,
});

// 공고를 아직 등록하지 않았을 때의 빈 일정 카드 구성과 FAQ 한 칸
export const EMPTY_NOTICE_SETTING: RecruitNoticeSetting = {
  schedules: [
    {
      key: 'document',
      title: '서류 접수',
      fields: [
        { ...emptyField('start', '시작 일시'), disallowPast: true },
        emptyField('end', '마감 일시', '마감 일시는 서류 결과 공개 예약 전까지 연장할 수 있습니다.'),
      ],
      isVisible: true,
    },
    { key: 'documentResult', title: '서류 결과 발표', fields: [emptyField('at', '일시')], isVisible: true },
    {
      key: 'interview',
      title: '면접',
      fields: [emptyField('start', '시작 일시'), emptyField('end', '마감 일시')],
      isVisible: true,
    },
    { key: 'finalResult', title: '최종 결과 발표', fields: [emptyField('at', '일시')], isVisible: true },
    { key: 'orientation', title: '오티', fields: [emptyField('at', '일시')], isVisible: true },
  ],
  faqs: [{ id: '1', question: '', answer: '' }],
};
