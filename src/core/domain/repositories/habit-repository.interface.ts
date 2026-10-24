import { Habit } from '../models/habit.model';

export interface IHabitRepository {
  getHabits(): Promise<Habit[]>;
  getHabitById(id: string): Promise<Habit | null>;
  saveHabit(habit: Habit): Promise<void>;
  saveHabits(habits: Habit[]): Promise<void>;
  deleteHabit(id: string): Promise<void>;
  reorderHabits(orderedIds: string[]): Promise<void>;
}
