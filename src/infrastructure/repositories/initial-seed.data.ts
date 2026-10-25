import { Habit } from '../../core/domain/models/habit.model';
import {
  addDays,
  formatToISODate,
  getStartOfWeekMonday,
} from '../../core/services/date.utils';

function generateSeedCompletedDates(
  seedRule: (cellIndex: number) => boolean,
  weeks: number = 19
): Record<string, boolean> {
  const result: Record<string, boolean> = {};
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const currentWeekMonday = getStartOfWeekMonday(today);
  const firstWeekMonday = addDays(currentWeekMonday, -(weeks - 1) * 7);

  // Today index in a 19*7 grid where weeks start on Monday
  const todayDayOfWeek = (today.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const todayIndex = (weeks - 1) * 7 + todayDayOfWeek;

  for (let i = 0; i <= todayIndex; i++) {
    const isDone = seedRule(i);
    if (isDone) {
      const cellDate = addDays(firstWeekMonday, i);
      result[formatToISODate(cellDate)] = true;
    }
  }

  return result;
}

const pseudoRandom = (n: number, s: number) => {
  const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function getInitialSeedHabits(): Habit[] {
  const today = new Date();
  const todayDayOfWeek = (today.getDay() + 6) % 7;
  const todayIndex = 18 * 7 + todayDayOfWeek;

  // 1. Read 20 pages (12 day streak, done today)
  const readDates = generateSeedCompletedDates((i) => {
    if (i >= todayIndex - 11 && i <= todayIndex) return true;
    if (i === todayIndex - 12) return false;
    return pseudoRandom(i, 1) < 0.72;
  });

  // 2. Workout (5 week streak, 3 per week, 2 done this week, today not done)
  const workoutDates = generateSeedCompletedDates((i) => {
    const week = Math.floor(i / 7);
    const day = i % 7;
    // Current week (week 18)
    if (week === 18) {
      // 2 completed days earlier in the week
      return day === 0 || day === 2;
    }
    // Previous 5 weeks met target (3+ days)
    if (week >= 13) {
      return day === 0 || day === 2 || day === 4 || (day === 5 && pseudoRandom(i, 4) < 0.5);
    }
    return pseudoRandom(i, 2) < 0.35;
  });

  // 3. Meditate (3 day streak, today not done)
  const meditateDates = generateSeedCompletedDates((i) => {
    // 3 days prior to today are done
    if (i >= todayIndex - 3 && i <= todayIndex - 1) return true;
    if (i === todayIndex) return false; // not done today
    if (i === todayIndex - 4) return false;
    return pseudoRandom(i, 3) < 0.45;
  });

  return [
    {
      id: 'habit_read_20_pages',
      name: 'Read 20 pages',
      color: '#4CAF50',
      tintColor: 'rgba(76, 175, 80, 0.16)',
      icon: 'book',
      frequency: { type: 'daily' },
      completedDates: readDates,
      notes: {
        '2026-10-09': 'Finished chapter 2, great insights on habits.',
        '2026-10-16': 'Read 25 pages today! Flow state was amazing.',
        '2026-10-20': 'Started new chapter on cue-routine-reward loop.',
        '2026-10-24': 'Reading outdoors in the evening. Quiet & peaceful.',
      },
      reminders: [
        {
          id: 'rem_read_1',
          time: '7:30',
          ampm: 'AM',
          days: [1, 1, 1, 1, 1, 0, 0],
          enabled: true,
        },
        {
          id: 'rem_read_2',
          time: '9:00',
          ampm: 'PM',
          days: [1, 1, 1, 1, 1, 1, 1],
          enabled: true,
        },
      ],
      createdAt: new Date(Date.now() - 120 * 86400000).toISOString(),
      isArchived: false,
    },
    {
      id: 'habit_workout',
      name: 'Workout',
      color: '#FF9800',
      tintColor: 'rgba(255, 152, 0, 0.16)',
      icon: 'dumbbell',
      frequency: { type: 'weekly', targetDaysPerWeek: 3 },
      completedDates: workoutDates,
      reminders: [
        {
          id: 'rem_workout_1',
          time: '6:00',
          ampm: 'PM',
          days: [1, 0, 1, 0, 1, 0, 0],
          enabled: true,
        },
      ],
      createdAt: new Date(Date.now() - 120 * 86400000).toISOString(),
      isArchived: false,
    },
    {
      id: 'habit_meditate',
      name: 'Meditate',
      color: '#2196F3',
      tintColor: 'rgba(33, 150, 243, 0.16)',
      icon: 'moon',
      frequency: { type: 'daily' },
      completedDates: meditateDates,
      reminders: [
        {
          id: 'rem_meditate_1',
          time: '8:00',
          ampm: 'AM',
          days: [1, 1, 1, 1, 1, 1, 1],
          enabled: true,
        },
      ],
      createdAt: new Date(Date.now() - 120 * 86400000).toISOString(),
      isArchived: false,
    },
    // Archived Habits matching reference mockup
    {
      id: 'habit_evening_walk',
      name: 'Evening walk',
      color: '#8BC34A',
      tintColor: 'rgba(139, 195, 74, 0.16)',
      icon: 'moon',
      frequency: { type: 'daily' },
      completedDates: (() => {
        const res: Record<string, boolean> = {};
        const base = new Date('2026-09-03');
        for (let i = 0; i < 96; i++) {
          res[formatToISODate(addDays(base, -i))] = true;
        }
        return res;
      })(),
      createdAt: '2026-05-01T00:00:00.000Z',
      archivedAt: '2026-09-03T00:00:00.000Z',
      isArchived: true,
    },
    {
      id: 'habit_journal',
      name: 'Journal',
      color: '#9C27B0',
      tintColor: 'rgba(156, 39, 176, 0.22)',
      icon: 'feather',
      frequency: { type: 'daily' },
      completedDates: (() => {
        const res: Record<string, boolean> = {};
        const base = new Date('2026-06-12');
        for (let i = 0; i < 41; i++) {
          res[formatToISODate(addDays(base, -i))] = true;
        }
        return res;
      })(),
      createdAt: '2026-03-01T00:00:00.000Z',
      archivedAt: '2026-06-12T00:00:00.000Z',
      isArchived: true,
    },
    {
      id: 'habit_no_coffee',
      name: 'No coffee after 2 PM',
      color: '#FFC107',
      tintColor: 'rgba(255, 193, 7, 0.16)',
      icon: 'coffee',
      frequency: { type: 'daily' },
      completedDates: (() => {
        const res: Record<string, boolean> = {};
        const base = new Date('2026-01-20');
        for (let i = 0; i < 63; i++) {
          res[formatToISODate(addDays(base, -i))] = true;
        }
        return res;
      })(),
      createdAt: '2025-11-01T00:00:00.000Z',
      archivedAt: '2026-01-20T00:00:00.000Z',
      isArchived: true,
    },
  ];
}
