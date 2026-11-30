export type FrequencyType = 'daily' | 'weekly' | 'monthly';
export type Day = string; // 'YYYY-MM-DD', local calendar day

export interface Habit {
  id: string;
  name: string;
  description: string;
  iconType: 'emoji' | 'symbol';
  iconValue: string;
  color: string; // e.g. '#4CAF50'
  frequencyType: FrequencyType;
  frequencyCount: number;
  startDate: Day;
  sortOrder: number;
  isArchived: boolean;
  archivedAt: string | null;
  createdAt: string;
}

export interface Completion {
  habitId: string;
  date: Day;
  note: string | null;
  createdAt?: string;
}

export interface Reminder {
  id: string;
  habitId: string | null; // null = the daily check-in
  time: string; // 'HH:mm'
  weekdays: number; // bitmask, Mon=1 ... Sun=64
  enabled: boolean;
}

export interface Settings {
  weekStart: 'monday' | 'sunday';
  theme: 'system' | 'light' | 'dark';
  haptics: boolean;
  onboarded: boolean;
  pro: boolean;
  checkInEnabled: boolean;
  checkInTime: string;
}
