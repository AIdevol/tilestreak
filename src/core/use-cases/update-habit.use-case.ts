import {
  FocusConfig,
  Habit,
  HabitFrequency,
  HabitIconType,
  HabitReminder,
} from '../domain/models/habit.model';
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
  reminders?: HabitReminder[];
  notes?: Record<string, string>;
  completedDates?: Record<string, boolean>;
  focusConfig?: FocusConfig;
}

export class UpdateHabitUseCase {
  constructor(private readonly habitRepository: IHabitRepository) {}

  public async execute(dto: UpdateHabitDTO): Promise<Habit> {
    const existing = await this.habitRepository.getHabitById(dto.id);
    if (!existing) {
      throw new Error(`Habit with ID ${dto.id} not found`);
    }

    let reminders = dto.reminders !== undefined ? dto.reminders : existing.reminders;
    if (dto.reminderTime !== undefined) {
      if (dto.reminderTime) {
        const parts = dto.reminderTime.split(':');
        const h = parseInt(parts[0] || '21', 10);
        const m = parts[1] || '00';
        const ampm = h >= 12 ? 'PM' : 'AM';
        const displayH = h === 0 ? '12' : h > 12 ? String(h - 12) : String(h);
        if (!reminders || reminders.length <= 1) {
          reminders = [
            {
              id: reminders?.[0]?.id || `rem_${Date.now()}`,
              time: `${displayH}:${m}`,
              ampm,
              days: reminders?.[0]?.days || [1, 1, 1, 1, 1, 1, 1],
              enabled: true,
            },
          ];
        }
      } else if (reminders && reminders.length <= 1) {
        reminders = [];
      }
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
      reminders,
      notes: dto.notes !== undefined ? dto.notes : existing.notes,
      completedDates: dto.completedDates !== undefined ? dto.completedDates : existing.completedDates,
      focusConfig: dto.focusConfig !== undefined ? dto.focusConfig : existing.focusConfig,
    };

    await this.habitRepository.saveHabit(updated);
    return updated;
  }
}
