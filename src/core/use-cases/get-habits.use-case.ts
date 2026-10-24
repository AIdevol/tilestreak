import { Habit } from '../domain/models/habit.model';
import { IHabitRepository } from '../domain/repositories/habit-repository.interface';

export class GetHabitsUseCase {
  constructor(private readonly habitRepository: IHabitRepository) {}

  public async execute(includeArchived: boolean = false): Promise<Habit[]> {
    const allHabits = await this.habitRepository.getHabits();
    if (includeArchived) {
      return allHabits;
    }
    return allHabits.filter((h) => !h.isArchived);
  }
}
