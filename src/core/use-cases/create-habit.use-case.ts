import {
  FocusConfig,
  Habit,
  HabitFrequency,
  HabitIconType,
  HabitReminder,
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
  reminders?: HabitReminder[];
  focusConfig?: FocusConfig;
}

export class CreateHabitUseCase {
  constructor(private readonly habitRepository: IHabitRepository) {}

  public async execute(dto: CreateHabitDTO): Promise<Habit> {
    const id = `habit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    let reminders: HabitReminder[] = dto.reminders ? [...dto.reminders] : [];
    if (reminders.length === 0 && dto.reminderTime) {
      const parts = dto.reminderTime.split(':');
      const h = parseInt(parts[0] || '21', 10);
      const m = parts[1] || '00';
      const ampm = h >= 12 ? 'PM' : 'AM';
      const displayH = h === 0 ? '12' : h > 12 ? String(h - 12) : String(h);
      reminders = [
        {
          id: `rem_${Date.now()}`,
          time: `${displayH}:${m}`,
          ampm,
          days: [1, 1, 1, 1, 1, 1, 1],
          enabled: true,
        },
      ];
    }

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
      reminders,
      focusConfig: dto.focusConfig,
      isArchived: false,
    };

    await this.habitRepository.saveHabit(newHabit);
    return newHabit;
  }
}
