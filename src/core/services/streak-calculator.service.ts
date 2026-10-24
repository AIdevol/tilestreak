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
  public static calculate(habit: Habit, todayDateStr: string = getTodayISODate()): StreakInfo {
    const isCompletedToday = Boolean(habit.completedDates[todayDateStr]);

    if (habit.frequency.type === 'weekly') {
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

    // Start checking from today if completed, or from yesterday if not
    let checkDate = isCompletedToday ? today : addDays(today, -1);

    while (true) {
      const dateKey = formatToISODate(checkDate);
      if (habit.completedDates[dateKey]) {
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
    const target = habit.frequency.targetDaysPerWeek ?? 3;
    const today = new Date();
    const currentWeekStart = getStartOfWeekMonday(today);

    // Count completions in the current week so far
    let currentWeekCompletions = 0;
    for (let i = 0; i < 7; i++) {
      const day = addDays(currentWeekStart, i);
      const dateKey = formatToISODate(day);
      if (habit.completedDates[dateKey]) {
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

    while (true) {
      let weekCompletions = 0;
      for (let i = 0; i < 7; i++) {
        const day = addDays(weekScanStart, i);
        const dateKey = formatToISODate(day);
        if (habit.completedDates[dateKey]) {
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
