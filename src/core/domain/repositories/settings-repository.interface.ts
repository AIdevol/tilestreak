import { UserSettings } from '../models/settings.model';

export interface ISettingsRepository {
  getSettings(): Promise<UserSettings>;
  saveSettings(settings: UserSettings): Promise<void>;
  updateSettings(partial: Partial<UserSettings>): Promise<UserSettings>;
}
