import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  getDaysInMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import type { Day, FrequencyType, Habit } from './types';

export type WeekStart = 'monday' | 'sunday';
export interface Period {
  start: Day;
  end: Day;
}

export const fmt = (d: Date): Day => format(d, 'yyyy-MM-dd');
export const parse = (day: Day): Date => parseISO(day);
export const todayKey = (): Day => fmt(new Date());

export function periodContaining(day: Day, type: FrequencyType, ws: WeekStart): Period {
  const d = parse(day);
  if (type === 'daily') return { start: day, end: day };
  if (type === 'weekly') {
    const o = { weekStartsOn: ws === 'monday' ? 1 : 0 } as const;
    return { start: fmt(startOfWeek(d, o)), end: fmt(endOfWeek(d, o)) };
  }
  return { start: fmt(startOfMonth(d)), end: fmt(endOfMonth(d)) };
}

export const previousPeriod = (p: Period, t: FrequencyType, ws: WeekStart) =>
  periodContaining(fmt(addDays(parse(p.start), -1)), t, ws);

export const nextPeriod = (p: Period, t: FrequencyType, ws: WeekStart) =>
  periodContaining(fmt(addDays(parse(p.end), 1)), t, ws);

export function target(h: Habit, p: Period): number {
  if (h.frequencyType === 'daily') return 1;
  if (h.frequencyType === 'weekly') return h.frequencyCount;
  return Math.min(h.frequencyCount, getDaysInMonth(parse(p.start))); // 31 in a 28-day month
}

export function countIn(done: ReadonlySet<Day>, p: Period): number {
  let n = 0;
  for (const d of done) {
    if (d >= p.start && d <= p.end) n += 1; // ISO strings sort correctly
  }
  return n;
}

export const isMet = (h: Habit, done: ReadonlySet<Day>, p: Period) =>
  countIn(done, p) >= target(h, p);
