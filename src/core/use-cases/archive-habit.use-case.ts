import { Habit } from '../domain/models/habit.model';
import { IHabitRepository } from '../domain/repositories/habit-repository.interface';

export class ArchiveHabitUseCase {
  constructor(private readonly habitRepository: IHabitRepository) {}

  public async execute(habitId: string, archive: boolean = true): Promise<Habit> {
    const habit = await this.habitRepository.getHabitById(habitId);
    if (!habit) {
      throw new Error(`Habit with id ${habitId} not found`);
    }

    const updatedHabit: Habit = {
      ...habit,
      isArchived: archive,
      archivedAt: archive ? (habit.archivedAt || new Date().toISOString()) : undefined,
    };

    await this.habitRepository.saveHabit(updatedHabit);
    return updatedHabit;
  }
}
