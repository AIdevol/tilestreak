import {
  countIn,
  isMet,
  nextPeriod,
  periodContaining,
  previousPeriod,
  target,
  type WeekStart,
} from './periods';
import type { Day, Habit } from './types';

/** Consecutive met periods ending now. The current period never breaks the streak while it is still open. */
export function currentStreak(
  h: Habit,
  done: ReadonlySet<Day>,
  today: Day,
  ws: WeekStart,
): number {
  let p = periodContaining(today, h.frequencyType, ws);
  let streak = isMet(h, done, p) ? 1 : 0;
  p = previousPeriod(p, h.frequencyType, ws);
  while (p.end >= h.startDate && isMet(h, done, p)) {
    streak += 1;
    p = previousPeriod(p, h.frequencyType, ws);
  }
  return streak;
}

export function bestStreak(
  h: Habit,
  done: ReadonlySet<Day>,
  today: Day,
  ws: WeekStart,
): number {
  const cur = periodContaining(today, h.frequencyType, ws);
  let p = periodContaining(h.startDate, h.frequencyType, ws);
  let run = 0;
  let best = 0;
  while (p.start <= cur.start) {
    if (isMet(h, done, p)) {
      run += 1;
      best = Math.max(best, run);
    } else if (p.start !== cur.start) {
      run = 0; // an unfinished current period does not end a run
    }
    p = nextPeriod(p, h.frequencyType, ws);
  }
  return best;
}

/** Met periods divided by finished periods, as 0..1. The open period only counts if already met. */
export function completionRate(
  h: Habit,
  done: ReadonlySet<Day>,
  today: Day,
  ws: WeekStart,
): number {
  const cur = periodContaining(today, h.frequencyType, ws);
  let p = periodContaining(h.startDate, h.frequencyType, ws);
  let met = 0;
  let total = 0;
  while (p.start <= cur.start) {
    const ok = isMet(h, done, p);
    if (p.start !== cur.start || ok) {
      total += 1;
      if (ok) met += 1;
    }
    p = nextPeriod(p, h.frequencyType, ws);
  }
  return total === 0 ? 0 : met / total;
}

/** The '2/3' label on a weekly or monthly card. */
export function progressLabel(
  h: Habit,
  done: ReadonlySet<Day>,
  today: Day,
  ws: WeekStart,
): string | null {
  if (h.frequencyType === 'daily') return null;
  const p = periodContaining(today, h.frequencyType, ws);
  return `${Math.min(countIn(done, p), target(h, p))}/${target(h, p)}`;
}
