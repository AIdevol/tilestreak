export type HabitIconType =
  | 'book'
  | 'dumbbell'
  | 'moon'
  | 'water'
  | 'star'
  | 'bell'
  | 'heart'
  | 'sun'
  | 'zap'
  | 'leaf'
  | 'coffee'
  | 'pencil'
  | 'smile'
  | 'clock'
  | 'target'
  | 'flag'
  | 'checkCircle'
  | 'calendar'
  | 'lock'
  | 'code'
  | 'flame'
  | 'music'
  | 'camera'
  | 'trophy'
  | 'globe'
  | 'shield'
  | 'mapPin'
  | 'apple'
  | 'briefcase'
  | 'sparkles'
  | 'bike'
  | 'run'
  | 'medal'
  | 'compass'
  | 'gift'
  | 'eye'
  | 'headphones'
  | 'bookmark'
  | 'feather'
  | 'sliders'
  | (string & {});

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
  notes?: Record<string, string>; // 'YYYY-MM-DD': note text
  createdAt: string;
  startDate?: string;
  reminderTime?: string;
  isArchived?: boolean;
  order?: number;
}

