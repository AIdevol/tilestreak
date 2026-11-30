export type WeekStartDay = 'Monday' | 'Sunday' | 'Saturday';
export type AppThemeOption = 'System' | 'Dark' | 'Light';
export type SceneryThemeId =
  | 'sunset_hills'
  | 'aurora_peaks'
  | 'sakura_dawn'
  | 'desert_dusk'
  | 'golden_tide'
  | 'rainy_forest'
  | 'moonlit_pines'
  | 'alpine_gold';

export type ReminderVibrationOption = 'Default' | 'Pulse' | 'Double' | 'Strong' | 'Off';
export type ReminderTuneOption = 'Default' | 'Gentle' | 'Energetic' | 'Zen' | 'Bell';
export type SupportedLanguage =
  | 'en'
  | 'hi'
  | 'fr'
  | 'bn'
  | 'te'
  | 'mr'
  | 'ta'
  | 'gu'
  | 'kn'
  | 'ml'
  | 'pa'
  | 'or';

export interface UserSettings {
  weekStartsOn: WeekStartDay;
  theme: AppThemeOption;
  sceneryTheme?: SceneryThemeId | null;
  language: SupportedLanguage;
  haptics: boolean;
  dailyCheckInEnabled: boolean;
  dailyCheckInTime: string;
  notificationsAllowed: boolean;
  isPro: boolean;
  reminderSound: boolean;
  reminderTune: ReminderTuneOption;
  reminderVibration: boolean;
  reminderVibrationPattern: ReminderVibrationOption;
  tileSound: boolean;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  weekStartsOn: 'Monday',
  theme: 'System',
  sceneryTheme: null,
  language: 'en',
  haptics: true,
  dailyCheckInEnabled: true,
  dailyCheckInTime: '9:00 PM',
  notificationsAllowed: true,
  isPro: false,
  reminderSound: true,
  reminderTune: 'Default',
  reminderVibration: true,
  reminderVibrationPattern: 'Pulse',
  tileSound: true,
};
