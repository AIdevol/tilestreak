import { Habit } from '../domain/models/habit.model';
import { TileCell, TileColumn } from '../domain/models/tile.model';
import {
  addDays,
  formatToISODate,
  getMondayFirstDayOfWeek,
  getStartOfWeekMonday,
  isSameDay,
} from './date.utils';

export class TileMatrixBuilderService {
  public static readonly DEFAULT_WEEKS_COUNT = 19;

  /**
   * Generates a matrix of columns (weeks), each containing 7 cells (Monday to Sunday).
   * The matrix ends with the current week.
   */
  public static build(
    habit?: Habit | null,
    weeksCount: number = TileMatrixBuilderService.DEFAULT_WEEKS_COUNT,
    referenceDate: Date = new Date()
  ): TileColumn[] {
    const today = new Date(referenceDate);
    today.setHours(0, 0, 0, 0);

    const currentWeekMonday = getStartOfWeekMonday(today);

    // Find the Monday of the first week (weeksCount - 1 weeks before current week)
    const firstWeekMonday = addDays(currentWeekMonday, -(weeksCount - 1) * 7);

    const columns: TileColumn[] = [];
    const completedDates = habit?.completedDates || {};
    const frozenDates = habit?.frozenDates || {};

    for (let w = 0; w < weeksCount; w++) {
      const weekStart = addDays(firstWeekMonday, w * 7);
      const column: TileCell[] = [];

      for (let d = 0; d < 7; d++) {
        const cellDate = addDays(weekStart, d);
        cellDate.setHours(0, 0, 0, 0);

        const dateString = formatToISODate(cellDate);
        const dayOfWeek = getMondayFirstDayOfWeek(cellDate);
        const isToday = isSameDay(cellDate, today);
        const isFuture = cellDate.getTime() > today.getTime();
        const isCompleted = isFuture ? false : Boolean(completedDates[dateString]);
        const isFrozen = isFuture ? false : Boolean(frozenDates[dateString]);

        column.push({
          dateString,
          dayOfWeek,
          isToday,
          isFuture,
          isCompleted,
          isFrozen,
        });
      }

      columns.push(column);
    }

    return columns;
  }
}
