import { describe, expect, it } from 'vitest';

import { toInterviewSchedule, toSlotGridEndTime } from './interviewTimes';

describe('toInterviewSchedule', () => {
  it('날짜별 칸을 시간표 기간과 칸별 id로 바꾼다', () => {
    const { schedule, slotIds } = toInterviewSchedule([
      {
        date: '2027-03-17',
        times: [
          { id: 3, time: '10:00:00', endTime: '12:00:00' },
          { id: 4, time: '12:00:00', endTime: '14:00:00' },
        ],
      },
      {
        date: '2027-03-16',
        times: [
          { id: 1, time: '10:00:00', endTime: '12:00:00' },
          { id: 2, time: '12:00:00', endTime: '14:00:00' },
        ],
      },
    ]);
    expect(schedule).toEqual({
      startDate: '2027-03-16',
      endDate: '2027-03-17',
      startTime: '10:00',
      endTime: '12:00',
      unitMinutes: 120,
    });
    expect(slotIds).toEqual({
      '2027-03-16T10:00': 1,
      '2027-03-16T12:00': 2,
      '2027-03-17T10:00': 3,
      '2027-03-17T12:00': 4,
    });
  });

  it('끝 시각이 없으면 이어진 칸의 간격을 단위 시간으로 쓴다', () => {
    const { schedule } = toInterviewSchedule([
      {
        date: '2027-03-16',
        times: [
          { id: 1, time: '10:00', endTime: null },
          { id: 2, time: '10:30', endTime: null },
        ],
      },
    ]);
    expect(schedule.unitMinutes).toBe(30);
  });

  it('등록된 시간이 없으면 빈 시간표를 돌려준다', () => {
    expect(toInterviewSchedule([])).toEqual({
      schedule: { startDate: '', endDate: '', startTime: '', endTime: '', unitMinutes: 60 },
      slotIds: {},
    });
  });
});

describe('toSlotGridEndTime', () => {
  it('종료 시각 대신 마지막 칸의 시작 시각을 돌려준다', () => {
    expect(toSlotGridEndTime('10:00', '18:00', 120)).toBe('16:00');
    expect(toSlotGridEndTime('10:00', '18:00', 60)).toBe('17:00');
  });

  it('나누어떨어지지 않으면 짧은 마지막 칸의 시작 시각을 돌려준다', () => {
    expect(toSlotGridEndTime('10:00', '17:00', 120)).toBe('16:00');
    expect(toSlotGridEndTime('10:00', '18:00', 180)).toBe('16:00');
  });

  it('입력이 덜 됐거나 범위가 잘못되면 종료 시각을 그대로 돌려준다', () => {
    expect(toSlotGridEndTime('', '18:00', 120)).toBe('18:00');
    expect(toSlotGridEndTime('18:00', '10:00', 120)).toBe('10:00');
  });
});
