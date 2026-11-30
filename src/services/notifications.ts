import { addDays, getDay, set } from 'date-fns';
import type * as NotificationsType from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { container } from '../core/di/container';
import { getTodayISODate, parseTimeString } from '../core/services/date.utils';
import { settingsRepository } from '../infrastructure/repositories/async-storage-settings.repository';
import { reminderAlertService, VIBRATION_PATTERNS } from './reminderAlertService';
import type { useStore as useStoreType } from '../store/useStore';

export const parseTime = parseTimeString;

let Notifications: typeof NotificationsType | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Notifications = require('expo-notifications');
  Notifications?.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch {
  // Safe fallback
}

function getISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (Platform.OS === 'android') {
      // Direct Android 13+ POST_NOTIFICATIONS runtime dialog
      if (Number(Platform.Version) >= 33) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const { PermissionsAndroid } = require('react-native');
          await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
          );
        } catch {
          // ignore
        }
      }

      const settings = await settingsRepository.getSettings();
      const pattern =
        settings.reminderVibration && settings.reminderVibrationPattern !== 'Off'
          ? VIBRATION_PATTERNS[settings.reminderVibrationPattern] || [0, 250, 150, 250]
          : undefined;

      if (Notifications) {
        await Notifications.setNotificationChannelAsync('reminders', {
          name: 'Habit & Task Reminders',
          importance: Notifications.AndroidImportance?.MAX ?? 5,
          vibrationPattern: pattern,
          enableVibrate: Boolean(pattern),
          enableLights: true,
          lightColor: '#4CAF50',
          lockscreenVisibility: Notifications.AndroidNotificationVisibility?.PUBLIC ?? 1,
          bypassDnd: false,
        });
      }
    }
    if (!Notifications) return false;
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      const res = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });
      status = res.status;
    }
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function sendInstantNotification(
  title: string,
  body: string,
  data?: Record<string, string>
) {
  if (Platform.OS === 'web' || !Notifications) return;
  try {
    const granted = await ensurePermission();
    if (!granted) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
        data: data || {},
        categoryIdentifier: data?.habitId ? 'habit' : undefined,
      },
      trigger: null,
    });
  } catch (err) {
    console.warn('Failed to send instant notification:', err);
  }
}

export async function rescheduleAll() {
  if (Platform.OS === 'web' || !Notifications) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;

    const habits = await container.habitRepository.getHabits();
    const settings = await settingsRepository.getSettings();
    if (!settings.notificationsAllowed) return;

    interface ScheduledItem {
      at: Date;
      title: string;
      body: string;
      data: Record<string, string>;
      categoryIdentifier?: string;
    }

    const items: ScheduledItem[] = [];
    const now = new Date();

    for (let i = 0; i < 14; i++) {
      const day = addDays(now, i);
      const dateKey = getISODate(day);
      const dayIndex = (getDay(day) + 6) % 7; // Monday=0 ... Sunday=6

      for (const habit of habits) {
        if (habit.isArchived) continue;
        // Skip if already completed for this date
        if (habit.completedDates?.[dateKey]) continue;

        // 1. Check habit.reminders
        if (habit.reminders && habit.reminders.length > 0) {
          for (const rem of habit.reminders) {
            if (!rem.enabled) continue;
            if (rem.days && rem.days[dayIndex] !== 1) continue;

            const timeParts = parseTime(rem.time, rem.ampm, rem.seconds);
            if (!timeParts) continue;

            const at = set(day, {
              hours: timeParts.hours,
              minutes: timeParts.minutes,
              seconds: timeParts.seconds || 0,
              milliseconds: 0,
            });

            if (at > now) {
              items.push({
                at,
                title: `Start Habit: ${habit.name}`,
                body: `It's time to start your habit: ${habit.name}! Tap to start. 🔥`,
                data: {
                  habitId: habit.id,
                  habitName: habit.name,
                  habitColor: habit.color,
                  reminderTime: rem.time,
                  url: `tilestreak://reminder/${habit.id}`,
                },
                categoryIdentifier: 'habit',
              });
            }
          }
        } else if (habit.reminderTime) {
          // Fallback to habit.reminderTime
          const timeParts = parseTime(habit.reminderTime);
          if (timeParts) {
            const at = set(day, {
              hours: timeParts.hours,
              minutes: timeParts.minutes,
              seconds: timeParts.seconds || 0,
              milliseconds: 0,
            });
            if (at > now) {
              items.push({
                at,
                title: habit.name,
                body: `Time for your habit: ${habit.name}!`,
                data: {
                  habitId: habit.id,
                  habitName: habit.name,
                  habitColor: habit.color,
                  reminderTime: habit.reminderTime,
                  url: `tilestreak://reminder/${habit.id}`,
                },
                categoryIdentifier: 'habit',
              });
            }
          }
        }

        // 2. Focus session scheduled start time
        if (habit.focusConfig?.enabled && habit.focusConfig.startTime) {
          const timeParts = parseTime(habit.focusConfig.startTime);
          if (timeParts) {
            const at = set(day, {
              hours: timeParts.hours,
              minutes: timeParts.minutes,
              seconds: 0,
              milliseconds: 0,
            });
            if (at > now) {
              items.push({
                at,
                title: `🎯 ${habit.name} Focus Session`,
                body: `Time to start your ${habit.focusConfig.minutes || 25}m focus session for ${habit.name}!`,
                data: {
                  habitId: habit.id,
                  url: `tilestreak://focus/${habit.id}`,
                },
                categoryIdentifier: 'habit',
              });
            }
          }
        }
      }

      // 3. Daily check-in notification
      if (settings.dailyCheckInEnabled && settings.dailyCheckInTime) {
        const timeParts = parseTime(settings.dailyCheckInTime);
        if (timeParts) {
          const at = set(day, {
            hours: timeParts.hours,
            minutes: timeParts.minutes,
            seconds: 0,
            milliseconds: 0,
          });
          if (at > now) {
            items.push({
              at,
              title: 'How did today go?',
              body: 'Tap to log your habits and keep your streak alive!',
              data: {
                habitId: '',
                url: 'tilestreak://checkin',
              },
            });
          }
        }
      }
    }

    items.sort((a, b) => +a.at - +b.at);
    // Limit to 64 items (iOS maximum scheduled notification limit)
    for (const it of items.slice(0, 64)) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: it.title,
          body: it.body,
          sound: settings.reminderSound,
          data: it.data,
          categoryIdentifier: it.categoryIdentifier,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: it.at,
          channelId: 'reminders',
        },
      });
    }
  } catch (err) {
    console.warn('Notifications reschedule error:', err);
  }
}

export function initNotifications() {
  if (Platform.OS === 'web' || !Notifications) return () => {};

  try {
    Notifications.setNotificationCategoryAsync('habit', [
      { identifier: 'START', buttonTitle: '🚀 Start Habit', options: { opensAppToForeground: true } },
      { identifier: 'DONE', buttonTitle: '✓ Mark done', options: { opensAppToForeground: false } },
      { identifier: 'SNOOZE', buttonTitle: '⏰ Snooze 10m', options: { opensAppToForeground: false } },
    ]).catch(() => {});

    // 1. Foreground listener: triggers the "Your Time Is Now" card directly when app is open
    const recvSub = Notifications.addNotificationReceivedListener((notification) => {
      const data = (notification.request.content.data || {}) as any;
      if (data?.habitId) {
        reminderAlertService.triggerReminderAlert({
          habitId: data.habitId,
          habitName: data.habitName || notification.request.content.title || undefined,
          habitColor: data.habitColor,
          reminderTime: data.reminderTime || 'Now',
        });
      }
    });

    // 2. Response listener: triggers when user taps notification in tray or taps action
    const sub = Notifications.addNotificationResponseReceivedListener(async (res) => {
      const { habitId, habitName, habitColor, reminderTime, url } = (res.notification.request.content.data || {}) as {
        habitId?: string;
        habitName?: string;
        habitColor?: string;
        reminderTime?: string;
        url?: string;
      };

      if (res.actionIdentifier === 'START' && habitId) {
        reminderAlertService.triggerReminderAlert({
          habitId,
          habitName: habitName || res.notification.request.content.title || undefined,
          habitColor,
          reminderTime: reminderTime || 'Now',
          autoStart: true,
        });
      } else if (res.actionIdentifier === 'DONE' && habitId) {
        const todayStr = getTodayISODate();
        try {
          await container.toggleHabitDayUseCase.execute(habitId, todayStr);
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const store = require('../store/useStore').useStore as typeof useStoreType;
          store.getState().toggleCompletion(habitId, todayStr);
          rescheduleAll().catch(() => {});
        } catch (e) {
          console.warn('Failed to mark habit done from notification:', e);
        }
      } else if (res.actionIdentifier === 'SNOOZE') {
        const c = res.notification.request.content;
        Notifications?.scheduleNotificationAsync({
          content: {
            title: c.title ?? '',
            body: c.body ?? '',
            sound: true,
            data: c.data,
            categoryIdentifier: 'habit',
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: 600, // 10 minutes
            channelId: 'reminders',
          },
        }).catch(() => {});
      } else if (habitId) {
        // Tapped notification -> open the "Start: Your time is now" card for the specific task!
        reminderAlertService.triggerReminderAlert({
          habitId,
          habitName: habitName || res.notification.request.content.title || undefined,
          habitColor,
          reminderTime: reminderTime || 'Now',
        });
      } else if (url) {
        Linking.openURL(url).catch(() => {});
      }
    });

    return () => {
      recvSub.remove();
      sub.remove();
    };
  } catch {
    return () => {};
  }
}
