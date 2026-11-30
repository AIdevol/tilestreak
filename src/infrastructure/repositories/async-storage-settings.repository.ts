import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_USER_SETTINGS,
  UserSettings,
} from '../../core/domain/models/settings.model';
import { ISettingsRepository } from '../../core/domain/repositories/settings-repository.interface';

const SETTINGS_STORAGE_KEY = '@tilestreak_settings_v1';

export class AsyncStorageSettingsRepository implements ISettingsRepository {
  private cache: UserSettings | null = null;
  private listeners: Set<(settings: UserSettings) => void> = new Set();

  public subscribe(listener: (settings: UserSettings) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(settings: UserSettings): void {
    this.listeners.forEach((l) => {
      try {
        l(settings);
      } catch (err) {
        console.error('Settings listener error:', err);
      }
    });
  }

  public async getSettings(): Promise<UserSettings> {
    if (this.cache !== null) {
      return { ...this.cache };
    }

    let loadedSettings: UserSettings = DEFAULT_USER_SETTINGS;

    try {
      const stored = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<UserSettings>;
        loadedSettings = {
          weekStartsOn: parsed.weekStartsOn ?? DEFAULT_USER_SETTINGS.weekStartsOn,
          theme: parsed.theme ?? DEFAULT_USER_SETTINGS.theme,
          sceneryTheme: parsed.sceneryTheme !== undefined ? parsed.sceneryTheme : DEFAULT_USER_SETTINGS.sceneryTheme,
          language: parsed.language ?? DEFAULT_USER_SETTINGS.language,
          haptics: parsed.haptics ?? DEFAULT_USER_SETTINGS.haptics,
          dailyCheckInEnabled: parsed.dailyCheckInEnabled ?? DEFAULT_USER_SETTINGS.dailyCheckInEnabled,
          dailyCheckInTime: parsed.dailyCheckInTime ?? DEFAULT_USER_SETTINGS.dailyCheckInTime,
          notificationsAllowed: parsed.notificationsAllowed ?? DEFAULT_USER_SETTINGS.notificationsAllowed,
          isPro: parsed.isPro ?? DEFAULT_USER_SETTINGS.isPro,
          reminderSound: parsed.reminderSound ?? DEFAULT_USER_SETTINGS.reminderSound,
          reminderTune: parsed.reminderTune ?? DEFAULT_USER_SETTINGS.reminderTune,
          reminderVibration: parsed.reminderVibration ?? DEFAULT_USER_SETTINGS.reminderVibration,
          reminderVibrationPattern: parsed.reminderVibrationPattern ?? DEFAULT_USER_SETTINGS.reminderVibrationPattern,
          tileSound: parsed.tileSound ?? DEFAULT_USER_SETTINGS.tileSound,
        };
      }
    } catch {
      loadedSettings = { ...DEFAULT_USER_SETTINGS };
    }

    this.cache = loadedSettings;
    return { ...loadedSettings };
  }

  public async saveSettings(settings: UserSettings): Promise<void> {
    this.cache = { ...settings };
    this.notify(this.cache);
    try {
      await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore write errors gracefully
    }
  }

  public async updateSettings(partial: Partial<UserSettings>): Promise<UserSettings> {
    const current = await this.getSettings();
    const updated = { ...current, ...partial };
    await this.saveSettings(updated);
    return updated;
  }
}

export const settingsRepository = new AsyncStorageSettingsRepository();
