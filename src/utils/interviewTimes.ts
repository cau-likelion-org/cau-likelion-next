import { formatInterviewRanges, toMinutesOfDay, toTimeOfDay } from './date';

export interface InterviewTimeSlot {
  id: number;
  startTime: string;
  endTime?: string | null;
}

export interface InterviewTimesByDate {
  date: string;
  times: InterviewTimeSlot[];
}

const DEFAULT_UNIT_MINUTES = 60;

const toHourMinute = (time: string) => time.slice(0, 5);

// 서버가 칸 단위로 내려주는 면접 시간을 시간표(기간·단위 시간)와 칸별 id로 바꾼다
export const toInterviewSchedule = (days: InterviewTimesByDate[]) => {
  const slotIds: Record<string, number> = {};
  const dates = days.map(({ date }) => date).sort();
  const starts = new Set<number>();
  let unitMinutes: number | undefined;

  days.forEach(({ date, times }) =>
    times.forEach(({ id, startTime, endTime }) => {
      const start = toMinutesOfDay(toHourMinute(startTime));
      slotIds[`${date}T${toHourMinute(startTime)}`] = id;
      starts.add(start);
      if (!unitMinutes && endTime) unitMinutes = toMinutesOfDay(toHourMinute(endTime)) - start;
    }),
  );

  const sortedStarts = [...starts].sort((a, b) => a - b);
  return {
    schedule: {
      startDate: dates[0] ?? '',
      endDate: dates[dates.length - 1] ?? '',
      startTime: sortedStarts.length ? toTimeOfDay(sortedStarts[0]) : '',
      endTime: sortedStarts.length ? toTimeOfDay(sortedStarts[sortedStarts.length - 1]) : '',
      unitMinutes: unitMinutes ?? (sortedStarts.length > 1 ? sortedStarts[1] - sortedStarts[0] : DEFAULT_UNIT_MINUTES),
    },
    slotIds,
  };
};

// 서버는 종료 시각까지를 단위 시간으로 나누고 남는 시간은 짧은 마지막 칸으로 만든다.
// 시간표는 종료 시각을 마지막 칸의 시작으로 그리므로, 마지막 칸 시작 시각으로 바꿔 넘긴다
export const toSlotGridEndTime = (startTime: string, endTime: string, unitMinutes: number) => {
  if (!startTime || !endTime || unitMinutes <= 0) return endTime;
  const start = toMinutesOfDay(startTime);
  const end = toMinutesOfDay(endTime);
  if (end <= start) return endTime;
  return toTimeOfDay(start + Math.floor((end - start - 1) / unitMinutes) * unitMinutes);
};

// 마지막 칸은 단위 시간보다 짧을 수 있어 칸마다 끝 시각을 그대로 쓴다
export const formatInterviewTimes = (days: InterviewTimesByDate[]) =>
  formatInterviewRanges(
    days.flatMap(({ date, times }) =>
      times.map(({ startTime, endTime }) => {
        const start = toMinutesOfDay(toHourMinute(startTime));
        return { date, start, end: endTime ? toMinutesOfDay(toHourMinute(endTime)) : start + DEFAULT_UNIT_MINUTES };
      }),
    ),
  );
