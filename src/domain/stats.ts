import { getDay } from 'date-fns';
import { parse, type WeekStart } from './periods';
import type { Day } from './types';

export interface DayOfWeekStat {
  dayName: string;
  dayIndex: number; // 0 = Mon or Sun depending on weekStart
  count: number;
}

export function computeTotalCompletions(done: ReadonlySet<Day>): number {
  return done.size;
}

export function computeDayOfWeekBreakdown(
  done: ReadonlySet<Day>,
  weekStart: WeekStart,
): DayOfWeekStat[] {
  const daysMon = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const daysSun = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const labels = weekStart === 'monday' ? daysMon : daysSun;

  const counts = [0, 0, 0, 0, 0, 0, 0];

  for (const dateStr of done) {
    const d = parse(dateStr);
    const dayOfWeek = getDay(d); // 0 = Sun, 1 = Mon ... 6 = Sat
    const index =
      weekStart === 'monday'
        ? (dayOfWeek + 6) % 7 // 0 = Mon, 6 = Sun
        : dayOfWeek; // 0 = Sun, 6 = Sat
    counts[index] += 1;
  }

  return labels.map((dayName, dayIndex) => ({
    dayName,
    dayIndex,
    count: counts[dayIndex],
  }));
}
