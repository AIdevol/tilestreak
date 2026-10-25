import {
  Habit,
  HabitFrequency,
  HabitIconType,
} from '../domain/models/habit.model';
import { IHabitRepository } from '../domain/repositories/habit-repository.interface';

export interface CreateHabitDTO {
  name: string;
  description?: string;
  color: string;
  tintColor: string;
  icon: HabitIconType;
  frequency: HabitFrequency;
  startDate?: string;
  reminderTime?: string;
}

export class CreateHabitUseCase {
  constructor(private readonly habitRepository: IHabitRepository) {}

  public async execute(dto: CreateHabitDTO): Promise<Habit> {
    const id = `habit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newHabit: Habit = {
      id,
      name: dto.name.trim(),
      description: dto.description?.trim() || undefined,
      color: dto.color,
      tintColor: dto.tintColor,
      icon: dto.icon,
      frequency: dto.frequency,
      completedDates: {},
      createdAt: new Date().toISOString(),
      startDate: dto.startDate || new Date().toISOString().split('T')[0],
      reminderTime: dto.reminderTime,
      isArchived: false,
    };

    await this.habitRepository.saveHabit(newHabit);
    return newHabit;
  }
}
