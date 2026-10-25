import { useCallback, useEffect, useState } from 'react';
import {
  AppThemeOption,
  DEFAULT_USER_SETTINGS,
  UserSettings,
  WeekStartDay,
} from '../../core/domain/models/settings.model';
import { settingsRepository } from '../../infrastructure/repositories/async-storage-settings.repository';

export function useSettingsViewModel() {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    settingsRepository.getSettings().then((loaded) => {
      if (mounted) {
        setSettings(loaded);
        setIsLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const updateSettings = useCallback(async (partial: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
    await settingsRepository.updateSettings(partial);
  }, []);

  const toggleHaptics = useCallback(() => {
    updateSettings({ haptics: !settings.haptics });
  }, [settings.haptics, updateSettings]);

  const setWeekStartsOn = useCallback(
    (weekStartsOn: WeekStartDay) => {
      updateSettings({ weekStartsOn });
    },
    [updateSettings],
  );

  const setTheme = useCallback(
    (theme: AppThemeOption) => {
      updateSettings({ theme });
    },
    [updateSettings],
  );

  const toggleDailyCheckIn = useCallback(() => {
    updateSettings({ dailyCheckInEnabled: !settings.dailyCheckInEnabled });
  }, [settings.dailyCheckInEnabled, updateSettings]);

  const setDailyCheckInTime = useCallback(
    (dailyCheckInTime: string) => {
      updateSettings({ dailyCheckInTime });
    },
    [updateSettings],
  );

  const toggleNotifications = useCallback(() => {
    updateSettings({ notificationsAllowed: !settings.notificationsAllowed });
  }, [settings.notificationsAllowed, updateSettings]);

  const setIsPro = useCallback(
    (isPro: boolean) => {
      updateSettings({ isPro });
    },
    [updateSettings],
  );

  return {
    settings,
    isLoading,
    updateSettings,
    toggleHaptics,
    setWeekStartsOn,
    setTheme,
    toggleDailyCheckIn,
    setDailyCheckInTime,
    toggleNotifications,
    setIsPro,
  };
}
