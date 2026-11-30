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

export interface HabitReminder {
  id: string;
  time: string; // e.g. "7:30" or "07:30:15"
  ampm: 'AM' | 'PM';
  days: number[]; // 7 elements (Mon=0 .. Sun=6): 1 = on, 0 = off
  enabled: boolean;
  seconds?: number; // optional second precision (0 - 59)
}

export interface FocusConfig {
  enabled: boolean;
  minutes: number; // default 120 (15 - 240)
  startTime?: string | null; // e.g. "09:00" or null for manual
  minMinutesForCredit?: number | null; // e.g. 60
  allowQuit?: boolean; // default true
  quitDelaySeconds?: number; // default 30
}

export interface FocusSession {
  id: string;
  habitId: string;
  habitName?: string;
  startedAt: number; // epoch ms
  endsAt: number; // epoch ms
  targetMinutes: number;
  stoppedAt?: number | null;
  completed: boolean;
  quitReason?: string;
  quitNotes?: string;
  elapsedSeconds?: number;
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
  frozenDates?: Record<string, boolean>; // 'YYYY-MM-DD': true (Streak Shield protection)
  notes?: Record<string, string>; // 'YYYY-MM-DD': note text
  reminders?: HabitReminder[];
  focusConfig?: FocusConfig;
  createdAt: string;
  startDate?: string;
  reminderTime?: string;
  isArchived?: boolean;
  archivedAt?: string;
  order?: number;
}

