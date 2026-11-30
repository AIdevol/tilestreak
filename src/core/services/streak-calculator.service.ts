import { Habit } from '../domain/models/habit.model';
import { StreakInfo } from '../domain/models/streak.model';
import {
  addDays,
  formatToISODate,
  getStartOfWeekMonday,
  getTodayISODate,
} from './date.utils';

export class StreakCalculatorService {
  /**
   * Calculates current streak and progress for a given habit.
   */
  public static calculate(habit?: Habit | null, todayDateStr: string = getTodayISODate()): StreakInfo {
    if (!habit) {
      return {
        currentStreak: 0,
        streakUnit: 'day',
        streakLabel: '0 day streak',
        isCompletedToday: false,
      };
    }

    const completedDates = habit.completedDates || {};
    const isCompletedToday = Boolean(completedDates[todayDateStr]);

    if (habit.frequency?.type === 'weekly') {
      return this.calculateWeeklyStreak(habit, todayDateStr, isCompletedToday);
    }

    return this.calculateDailyStreak(habit, todayDateStr, isCompletedToday);
  }

  private static calculateDailyStreak(
    habit: Habit,
    todayDateStr: string,
    isCompletedToday: boolean
  ): StreakInfo {
    let streak = 0;
    const today = new Date();
    const completedDates = habit.completedDates || {};
    const frozenDates = habit.frozenDates || {};

    // Start checking from today if completed, or from yesterday if not
    let checkDate = isCompletedToday ? today : addDays(today, -1);
    let iterations = 0;
    const MAX_DAYS_CHECK = 3650; // Max 10 years safety cap

    while (iterations < MAX_DAYS_CHECK) {
      iterations++;
      const dateKey = formatToISODate(checkDate);
      if (completedDates[dateKey] || frozenDates[dateKey]) {
        streak += 1;
        checkDate = addDays(checkDate, -1);
      } else {
        break;
      }
    }

    const streakLabel = `${streak} day streak`;

    return {
      currentStreak: streak,
      streakUnit: 'day',
      streakLabel,
      isCompletedToday,
    };
  }

  private static calculateWeeklyStreak(
    habit: Habit,
    todayDateStr: string,
    isCompletedToday: boolean
  ): StreakInfo {
    const rawTarget = habit.frequency?.targetDaysPerWeek ?? 3;
    const target = Math.max(1, isNaN(rawTarget) ? 3 : rawTarget);
    const today = new Date();
    const currentWeekStart = getStartOfWeekMonday(today);
    const completedDates = habit.completedDates || {};

    // Count completions in the current week so far
    let currentWeekCompletions = 0;
    for (let i = 0; i < 7; i++) {
      const day = addDays(currentWeekStart, i);
      const dateKey = formatToISODate(day);
      if (completedDates[dateKey]) {
        currentWeekCompletions += 1;
      }
    }

    const progressLabel = `${currentWeekCompletions}/${target}`;

    // Calculate streak of weeks meeting target
    let weekStreak = 0;
    const currentWeekMet = currentWeekCompletions >= target;

    // Start scanning backwards from current week if met, or previous week if not
    let weekScanStart = currentWeekMet
      ? currentWeekStart
      : addDays(currentWeekStart, -7);

    let weekIterations = 0;
    const MAX_WEEKS_CHECK = 520; // 10 years safety cap

    while (weekIterations < MAX_WEEKS_CHECK) {
      weekIterations++;
      let weekCompletions = 0;
      for (let i = 0; i < 7; i++) {
        const day = addDays(weekScanStart, i);
        const dateKey = formatToISODate(day);
        if (completedDates[dateKey]) {
          weekCompletions += 1;
        }
      }

      if (weekCompletions >= target) {
        weekStreak += 1;
        weekScanStart = addDays(weekScanStart, -7);
      } else {
        break;
      }
    }

    const streakLabel = `${weekStreak} week streak, ${target} per week`;

    return {
      currentStreak: weekStreak,
      streakUnit: 'week',
      streakLabel,
      progressLabel,
      isCompletedToday,
    };
  }
}
