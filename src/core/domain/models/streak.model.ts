export interface StreakInfo {
  currentStreak: number;
  streakUnit: 'day' | 'week';
  streakLabel: string; // e.g. "12 day streak", "5 week streak, 3 per week"
  progressLabel?: string; // e.g. "2/3"
  isCompletedToday: boolean;
}
