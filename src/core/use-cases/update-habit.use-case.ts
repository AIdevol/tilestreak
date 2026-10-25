import { Habit, HabitFrequency, HabitIconType } from '../domain/models/habit.model';
import { IHabitRepository } from '../domain/repositories/habit-repository.interface';

export interface UpdateHabitDTO {
  id: string;
  name: string;
  description?: string;
  icon: HabitIconType;
  color: string;
  tintColor: string;
  frequency: HabitFrequency;
  reminderTime?: string;
}

export class UpdateHabitUseCase {
  constructor(private readonly habitRepository: IHabitRepository) {}

  public async execute(dto: UpdateHabitDTO): Promise<Habit> {
    const existing = await this.habitRepository.getHabitById(dto.id);
    if (!existing) {
      throw new Error(`Habit with ID ${dto.id} not found`);
    }

    const updated: Habit = {
      ...existing,
      name: dto.name.trim(),
      description: dto.description?.trim(),
      icon: dto.icon,
      color: dto.color,
      tintColor: dto.tintColor,
      frequency: dto.frequency,
      reminderTime: dto.reminderTime,
    };

    await this.habitRepository.saveHabit(updated);
    return updated;
  }
}
