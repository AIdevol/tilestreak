import { Habit, HabitFrequency, HabitIconType } from '../domain/models/habit.model';
import { IHabitRepository } from '../domain/repositories/habit-repository.interface';

export interface UpdateHabitDTO {
  id: string;
  name?: string;
  description?: string;
  icon?: HabitIconType;
  color?: string;
  tintColor?: string;
  frequency?: HabitFrequency;
  reminderTime?: string;
  notes?: Record<string, string>;
  completedDates?: Record<string, boolean>;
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
      name: dto.name !== undefined ? dto.name.trim() : existing.name,
      description: dto.description !== undefined ? dto.description.trim() : existing.description,
      icon: dto.icon !== undefined ? dto.icon : existing.icon,
      color: dto.color !== undefined ? dto.color : existing.color,
      tintColor: dto.tintColor !== undefined ? dto.tintColor : existing.tintColor,
      frequency: dto.frequency !== undefined ? dto.frequency : existing.frequency,
      reminderTime: dto.reminderTime !== undefined ? dto.reminderTime : existing.reminderTime,
      notes: dto.notes !== undefined ? dto.notes : existing.notes,
      completedDates: dto.completedDates !== undefined ? dto.completedDates : existing.completedDates,
    };

    await this.habitRepository.saveHabit(updated);
    return updated;
  }
}

