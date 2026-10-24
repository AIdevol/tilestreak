import { Habit } from '../domain/models/habit.model';
import { IHabitRepository } from '../domain/repositories/habit-repository.interface';
import { getTodayISODate } from '../services/date.utils';

export class ToggleHabitDayUseCase {
  constructor(private readonly habitRepository: IHabitRepository) {}

  public async execute(habitId: string, dateStr: string = getTodayISODate()): Promise<Habit> {
    const habit = await this.habitRepository.getHabitById(habitId);
    if (!habit) {
      throw new Error(`Habit with id ${habitId} not found`);
    }

    const currentStatus = Boolean(habit.completedDates[dateStr]);
    const updatedCompletedDates = { ...habit.completedDates };

    if (currentStatus) {
      delete updatedCompletedDates[dateStr];
    } else {
      updatedCompletedDates[dateStr] = true;
    }

    const updatedHabit: Habit = {
      ...habit,
      completedDates: updatedCompletedDates,
    };

    await this.habitRepository.saveHabit(updatedHabit);
    return updatedHabit;
  }
}
