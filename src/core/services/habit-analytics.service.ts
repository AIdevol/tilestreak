import { Habit } from '../domain/models/habit.model';
import {
  addDays,
  formatToISODate,
  getStartOfWeekMonday,
  isSameDay,
  parseISODate,
} from './date.utils';
import { StreakCalculatorService } from './streak-calculator.service';

export interface HabitDetailedStats {
  currentStreak: number;
  streakLabel: string;
  bestStreak: number;
  completionRate: string;
  totalCompletions: number;
  isCompletedToday: boolean;
  subtitle: string;
}

export interface GridCell {
  dateStr: string;
  isCompleted: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface WeekDayItem {
  label: string;
  fullName: string;
  dateStr: string;
  isCompleted: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface WeekdayBarItem {
  dayLabel: string;
  count: number;
  height: number;
  isPeak: boolean;
}

export interface MonthBarItem {
  monthLabel: string;
  count: number;
  height: number;
  isPeak: boolean;
}

export interface MonthChartStats {
  bars: MonthBarItem[];
  firstMonthLabel: string;
  lastMonthLabel: string;
}

export interface CalendarDayCell {
  isBlank: boolean;
  dayNumber: number;
  dateStr: string;
  isToday: boolean;
  isFuture: boolean;
  isDone: boolean;
  hasNote: boolean;
  noteText?: string;
  ariaLabel: string;
}

export interface MonthCalendarData {
  year: number;
  month: number;
  monthName: string;
  cells: CalendarDayCell[];
  completedCount: number;
  daysElapsed: number;
  percentage: number;
  progressLabel: string;
}

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const FULL_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAY_SHORT_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const WEEKDAY_FULL_NAMES = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
];

export class HabitAnalyticsService {
  /**
   * Calculates overview statistics for habit detail screen.
   */
  public static calculateDetailedStats(habit: Habit, today: Date = new Date()): HabitDetailedStats {
    const todayStr = formatToISODate(today);
    const streakInfo = StreakCalculatorService.calculate(habit, todayStr);
    const completedDates = Object.keys(habit.completedDates).filter(
      (k) => Boolean(habit.completedDates[k]),
    );

    const totalCompletions = completedDates.length;

    // Calculate Best Streak
    let bestStreak = streakInfo.currentStreak;
    if (completedDates.length > 0) {
      const sortedDates = [...completedDates].sort();
      let currentRun = 1;
      let maxRun = 1;

      for (let i = 1; i < sortedDates.length; i++) {
        const prev = parseISODate(sortedDates[i - 1]);
        const curr = parseISODate(sortedDates[i]);
        const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
          currentRun += 1;
          if (currentRun > maxRun) maxRun = currentRun;
        } else if (diffDays > 1) {
          currentRun = 1;
        }
      }
      bestStreak = Math.max(bestStreak, maxRun);
    }

    // Completion Rate: completed days vs total active days
    const createdDate = habit.createdAt ? new Date(habit.createdAt) : addDays(today, -30);
    const totalDaysElapsed = Math.max(
      1,
      Math.min(365, Math.round((today.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24)) + 1),
    );
    const ratePercentage = Math.min(100, Math.round((totalCompletions / totalDaysElapsed) * 100));
    const completionRate = `${Math.max(1, ratePercentage)}%`;

    // Subtitle e.g. "Daily goal, started 14 Mar 2026"
    const startDay = createdDate.getDate();
    const startMonth = SHORT_MONTHS[createdDate.getMonth()];
    const startYear = createdDate.getFullYear();
    const freqPrefix =
      habit.frequency.type === 'weekly'
        ? `${habit.frequency.targetDaysPerWeek ?? 3} per week`
        : 'Daily goal';
    const subtitle = `${freqPrefix}, started ${startDay} ${startMonth} ${startYear}`;

    return {
      currentStreak: streakInfo.currentStreak,
      streakLabel: streakInfo.streakLabel,
      bestStreak: Math.max(bestStreak, streakInfo.currentStreak),
      completionRate,
      totalCompletions,
      isCompletedToday: streakInfo.isCompletedToday,
      subtitle,
    };
  }

  /**
   * Generates a 53-week x 7-day contribution grid (371 cells total)
   * grouped by week columns from 52 weeks ago to the current week.
   */
  public static getPastYearGrid(habit: Habit, today: Date = new Date()): GridCell[][] {
    const currentWeekMonday = getStartOfWeekMonday(today);
    const startMonday = addDays(currentWeekMonday, -52 * 7);

    const weeks: GridCell[][] = [];

    for (let w = 0; w < 53; w++) {
      const weekCells: GridCell[] = [];
      for (let d = 0; d < 7; d++) {
        const cellDate = addDays(startMonday, w * 7 + d);
        const dateStr = formatToISODate(cellDate);
        const isFuture = cellDate.getTime() > today.getTime() && !isSameDay(cellDate, today);
        const isToday = isSameDay(cellDate, today);
        const isCompleted = !isFuture && Boolean(habit.completedDates[dateStr]);

        weekCells.push({
          dateStr,
          isCompleted,
          isToday,
          isFuture,
        });
      }
      weeks.push(weekCells);
    }

    return weeks;
  }

  /**
   * Generates this week's 7 days (Monday - Sunday) status.
   */
  public static getThisWeekDays(habit: Habit, today: Date = new Date()): WeekDayItem[] {
    const currentWeekMonday = getStartOfWeekMonday(today);

    return WEEKDAY_SHORT_LABELS.map((label, index) => {
      const day = addDays(currentWeekMonday, index);
      const dateStr = formatToISODate(day);
      const isToday = isSameDay(day, today);
      const isFuture = day.getTime() > today.getTime() && !isToday;
      const isCompleted = !isFuture && Boolean(habit.completedDates[dateStr]);

      return {
        label,
        fullName: WEEKDAY_FULL_NAMES[index],
        dateStr,
        isCompleted,
        isToday,
        isFuture,
      };
    });
  }

  /**
   * Generates completions by weekday (Monday=0 to Sunday=6).
   */
  public static getWeekdayStats(habit: Habit): WeekdayBarItem[] {
    const counts = [0, 0, 0, 0, 0, 0, 0];

    Object.keys(habit.completedDates).forEach((dateStr) => {
      if (habit.completedDates[dateStr]) {
        const date = parseISODate(dateStr);
        // Monday=0 ... Sunday=6
        const dayIdx = (date.getDay() + 6) % 7;
        counts[dayIdx] += 1;
      }
    });

    const maxCount = Math.max(...counts, 1);

    return WEEKDAY_SHORT_LABELS.map((label, idx) => {
      const count = counts[idx];
      // Min 12px, max 48px height within 52px card area
      const height = count === 0 ? 10 : Math.round(12 + (count / maxCount) * 36);
      const isPeak = count > 0 && count === maxCount;

      return {
        dayLabel: label,
        count,
        height,
        isPeak,
      };
    });
  }

  /**
   * Generates completions over the last 12 months.
   */
  public static getLast12MonthsStats(habit: Habit, today: Date = new Date()): MonthChartStats {
    const monthCounts: { label: string; count: number }[] = [];
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth(); // 0-11

    for (let i = 11; i >= 0; i--) {
      const targetDate = new Date(currentYear, currentMonth - i, 1);
      const mIdx = targetDate.getMonth();
      const yr = targetDate.getFullYear();
      const label = SHORT_MONTHS[mIdx];

      // Count completions in this year and month
      let count = 0;
      Object.keys(habit.completedDates).forEach((dateStr) => {
        if (habit.completedDates[dateStr]) {
          const [y, m] = dateStr.split('-').map(Number);
          if (y === yr && m === mIdx + 1) {
            count += 1;
          }
        }
      });

      monthCounts.push({ label, count });
    }

    const maxCount = Math.max(...monthCounts.map((m) => m.count), 1);

    const bars: MonthBarItem[] = monthCounts.map((m) => {
      const height = m.count === 0 ? 8 : Math.round(10 + (m.count / maxCount) * 38);
      const isPeak = m.count > 0 && m.count === maxCount;
      return {
        monthLabel: m.label,
        count: m.count,
        height,
        isPeak,
      };
    });

    return {
      bars,
      firstMonthLabel: monthCounts[0]?.label ?? '',
      lastMonthLabel: monthCounts[monthCounts.length - 1]?.label ?? '',
    };
  }

  /**
   * Computes full calendar grid and progress stats for a given year & month.
   */
  public static getMonthCalendarData(
    habit: Habit,
    year: number,
    month: number,
    today: Date = new Date()
  ): MonthCalendarData {
    const todayStr = formatToISODate(today);
    const todayNormalized = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const firstDay = new Date(year, month, 1);
    // Monday-first offset: Mon=0 .. Sun=6
    const offset = (firstDay.getDay() + 6) % 7;
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Determine total cells: round up to nearest multiple of 7 (35 or 42)
    const totalCells = Math.ceil((offset + totalDays) / 7) * 7;

    const cells: CalendarDayCell[] = [];
    let completedCount = 0;

    // Elapsed days in month
    let daysElapsed = 0;
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
    const isPastMonth =
      year < today.getFullYear() || (year === today.getFullYear() && month < today.getMonth());

    if (isCurrentMonth) {
      daysElapsed = Math.min(today.getDate(), totalDays);
    } else if (isPastMonth) {
      daysElapsed = totalDays;
    } else {
      daysElapsed = 0;
    }

    for (let i = 0; i < totalCells; i++) {
      const dayNum = i - offset + 1;
      if (dayNum < 1 || dayNum > totalDays) {
        cells.push({
          isBlank: true,
          dayNumber: 0,
          dateStr: '',
          isToday: false,
          isFuture: false,
          isDone: false,
          hasNote: false,
          ariaLabel: '',
        });
        continue;
      }

      const cellDate = new Date(year, month, dayNum);
      const dateStr = formatToISODate(cellDate);
      const isToday = dateStr === todayStr;
      const isFuture = cellDate.getTime() > todayNormalized.getTime();
      const isDone = !isFuture && Boolean(habit.completedDates[dateStr]);
      const noteText = habit.notes ? habit.notes[dateStr] : undefined;
      const hasNote = Boolean(noteText && noteText.trim().length > 0);

      if (isDone && dayNum <= daysElapsed) {
        completedCount += 1;
      }

      const dayName = WEEKDAY_FULL_NAMES[(cellDate.getDay() + 6) % 7];
      const statusLabel = isFuture ? 'upcoming' : isDone ? 'done' : 'missed';
      const ariaLabel = `${dayName} ${dayNum} ${FULL_MONTH_NAMES[month]}, ${statusLabel}${
        hasNote ? ', has note' : ''
      }`;

      cells.push({
        isBlank: false,
        dayNumber: dayNum,
        dateStr,
        isToday,
        isFuture,
        isDone,
        hasNote,
        noteText,
        ariaLabel,
      });
    }

    const percentage = daysElapsed > 0 ? Math.round((completedCount / daysElapsed) * 100) : 0;
    const progressLabel = `${completedCount} of ${daysElapsed} days so far`;

    return {
      year,
      month,
      monthName: FULL_MONTH_NAMES[month],
      cells,
      completedCount,
      daysElapsed,
      percentage,
      progressLabel,
    };
  }
}

