export type WeekStartDay = 'Monday' | 'Sunday' | 'Saturday';
export type AppThemeOption = 'System' | 'Dark' | 'Light';

export interface UserSettings {
  weekStartsOn: WeekStartDay;
  theme: AppThemeOption;
  haptics: boolean;
  dailyCheckInEnabled: boolean;
  dailyCheckInTime: string;
  notificationsAllowed: boolean;
  isPro: boolean;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  weekStartsOn: 'Monday',
  theme: 'System',
  haptics: true,
  dailyCheckInEnabled: true,
  dailyCheckInTime: '9:00 PM',
  notificationsAllowed: true,
  isPro: false,
};
