export type HabitIconType =
  | 'book'
  | 'dumbbell'
  | 'moon'
  | 'water'
  | 'code'
  | 'heart'
  | 'zap'
  | 'flame';

export type HabitFrequencyType = 'daily' | 'weekly';

export interface HabitFrequency {
  type: HabitFrequencyType;
  targetDaysPerWeek?: number; // e.g. 3 for "3 per week"
}

export interface Habit {
  id: string;
  name: string;
  description?: string;
  color: string;
  tintColor: string;
  icon: HabitIconType;
  frequency: HabitFrequency;
  completedDates: Record<string, boolean>; // 'YYYY-MM-DD': true
  createdAt: string;
  startDate?: string;
  reminderTime?: string;
  isArchived?: boolean;
  order?: number;
}
