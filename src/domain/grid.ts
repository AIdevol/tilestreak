import { addDays, startOfWeek } from 'date-fns';
import { fmt, parse, type WeekStart } from './periods';
import type { Day } from './types';

export type CellState = 'done' | 'missed' | 'future' | 'before';
export interface Cell {
  date: Day;
  state: CellState;
  isToday: boolean;
}

/** Columns of 7 days, oldest week first. The last column is the week containing today. */
export function buildGrid(opts: {
  weeks: number;
  today: Day;
  startDate: Day;
  done: ReadonlySet<Day>;
  weekStart: WeekStart;
}): Cell[][] {
  const { weeks, today, startDate, done, weekStart } = opts;
  const o = { weekStartsOn: weekStart === 'monday' ? 1 : 0 } as const;
  const first = addDays(startOfWeek(parse(today), o), -(weeks - 1) * 7);
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = fmt(addDays(first, w * 7 + d));
      const state: CellState =
        date > today
          ? 'future'
          : date < startDate
            ? 'before'
            : done.has(date)
              ? 'done'
              : 'missed';
      return { date, state, isToday: date === today };
    }),
  );
}
