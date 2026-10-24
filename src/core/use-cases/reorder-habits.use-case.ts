import { IHabitRepository } from '../domain/repositories/habit-repository.interface';

export class ReorderHabitsUseCase {
  constructor(private readonly habitRepository: IHabitRepository) {}

  public async execute(orderedHabitIds: string[]): Promise<void> {
    if (!orderedHabitIds || orderedHabitIds.length === 0) {
      return;
    }
    await this.habitRepository.reorderHabits(orderedHabitIds);
  }
}
