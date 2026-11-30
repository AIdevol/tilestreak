import { useCallback, useEffect, useState } from 'react';
import {
  AppThemeOption,
  DEFAULT_USER_SETTINGS,
  ReminderTuneOption,
  ReminderVibrationOption,
  SupportedLanguage,
  UserSettings,
  WeekStartDay,
} from '../../core/domain/models/settings.model';
import { settingsRepository } from '../../infrastructure/repositories/async-storage-settings.repository';
import { ensurePermission, rescheduleAll } from '../../services/notifications';
import { useStore } from '../../store/useStore';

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

    const unsubscribe = settingsRepository.subscribe((updated) => {
      if (mounted) {
        setSettings(updated);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const updateSettings = useCallback(async (partial: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
    await settingsRepository.updateSettings(partial);
  }, []);

  const toggleHaptics = useCallback(() => {
    updateSettings({ haptics: !settings.haptics });
  }, [settings.haptics, updateSettings]);

  const toggleTileSound = useCallback(() => {
    updateSettings({ tileSound: !settings.tileSound });
  }, [settings.tileSound, updateSettings]);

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

  const setLanguage = useCallback(
    (language: SupportedLanguage) => {
      updateSettings({ language });
    },
    [updateSettings],
  );

  const toggleDailyCheckIn = useCallback(async () => {
    const nextVal = !settings.dailyCheckInEnabled;
    await updateSettings({ dailyCheckInEnabled: nextVal });
    useStore.getState().setSetting('checkInEnabled', nextVal);
    if (nextVal) {
      await ensurePermission();
    }
    rescheduleAll().catch(() => {});
  }, [settings.dailyCheckInEnabled, updateSettings]);

  const setDailyCheckInTime = useCallback(
    async (dailyCheckInTime: string) => {
      await updateSettings({ dailyCheckInTime });
      useStore.getState().setSetting('checkInTime', dailyCheckInTime);
      rescheduleAll().catch(() => {});
    },
    [updateSettings],
  );

  const toggleNotifications = useCallback(async () => {
    const nextVal = !settings.notificationsAllowed;
    await updateSettings({ notificationsAllowed: nextVal });
    if (nextVal) {
      await ensurePermission();
    }
    rescheduleAll().catch(() => {});
  }, [settings.notificationsAllowed, updateSettings]);

  const setIsPro = useCallback(
    (isPro: boolean) => {
      updateSettings({ isPro });
      useStore.getState().setSetting('pro', isPro);
    },
    [updateSettings],
  );

  const setReminderSound = useCallback(
    async (reminderSound: boolean) => {
      await updateSettings({ reminderSound });
      rescheduleAll().catch(() => {});
    },
    [updateSettings]
  );

  const setReminderTune = useCallback(
    async (reminderTune: ReminderTuneOption) => {
      await updateSettings({ reminderTune });
      rescheduleAll().catch(() => {});
    },
    [updateSettings]
  );

  const setReminderVibration = useCallback(
    async (reminderVibration: boolean) => {
      await updateSettings({ reminderVibration });
      rescheduleAll().catch(() => {});
    },
    [updateSettings]
  );

  const setReminderVibrationPattern = useCallback(
    async (reminderVibrationPattern: ReminderVibrationOption) => {
      await updateSettings({ reminderVibrationPattern });
      rescheduleAll().catch(() => {});
    },
    [updateSettings]
  );

  return {
    settings,
    isLoading,
    updateSettings,
    toggleHaptics,
    toggleTileSound,
    setWeekStartsOn,
    setTheme,
    setLanguage,
    toggleDailyCheckIn,
    setDailyCheckInTime,
    toggleNotifications,
    setIsPro,
    setReminderSound,
    setReminderTune,
    setReminderVibration,
    setReminderVibrationPattern,
  };
}
