import { toMinutesOfDay, toTimeOfDay } from './date';

export interface InterviewTimeSlot {
  id: number;
  time: string;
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
    times.forEach(({ id, time, endTime }) => {
      const start = toMinutesOfDay(toHourMinute(time));
      slotIds[`${date}T${toHourMinute(time)}`] = id;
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
