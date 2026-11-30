import { Platform, Vibration } from 'react-native';
import { ReminderVibrationOption } from '../core/domain/models/settings.model';
import { settingsRepository } from '../infrastructure/repositories/async-storage-settings.repository';
import { container } from '../core/di/container';
import { getTodayISODate, parseTimeString } from '../core/services/date.utils';
import { nativeAppBlocker } from './nativeAppBlocker';
import { audioService } from './audioService';
import { hapticsService } from './haptics';

export interface ReminderAlertPayload {
  habitId: string;
  habitName?: string;
  habitColor?: string;
  reminderTime?: string;
  autoStart?: boolean;
}

type ReminderAlertListener = (payload: ReminderAlertPayload | null) => void;

export const VIBRATION_PATTERNS: Record<ReminderVibrationOption, number[]> = {
  Default: [0, 250, 150, 250],
  Pulse: [0, 200, 100, 200, 100, 250],
  Double: [0, 150, 100, 150],
  Strong: [0, 500, 200, 500, 200, 500],
  Off: [],
};

class ReminderAlertService {
  private activePayload: ReminderAlertPayload | null = null;
  private listeners: Set<ReminderAlertListener> = new Set();
  private triggeredKeysToday: Set<string> = new Set();

  public subscribe(listener: ReminderAlertListener): () => void {
    this.listeners.add(listener);
    // Deliver active payload immediately if already open
    if (this.activePayload) {
      try {
        listener(this.activePayload);
      } catch (err) {
        console.warn('Listener error in reminderAlertService subscribe:', err);
      }
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  public async checkDueReminders(): Promise<void> {
    if (this.activePayload) return;

    try {
      const habits = await container.habitRepository.getHabits();
      if (!habits || habits.length === 0) return;

      const now = new Date();
      const currentHours = now.getHours();
      const currentMins = now.getMinutes();
      const currentSecs = now.getSeconds();
      const currentTotalSeconds = currentHours * 3600 + currentMins * 60 + currentSecs;
      const jsDay = now.getDay();
      const dayIndex = (jsDay + 6) % 7; // Monday=0 .. Sunday=6
      const todayISODate = getTodayISODate();

      for (const habit of habits) {
        if (habit.isArchived) continue;
        if (habit.completedDates?.[todayISODate]) continue;

        if (habit.reminders && habit.reminders.length > 0) {
          for (const reminder of habit.reminders) {
            if (!reminder.enabled) continue;
            if (reminder.days && reminder.days[dayIndex] === 0) continue;

            const parsed = parseTimeString(reminder.time, reminder.ampm, reminder.seconds);
            if (!parsed) continue;

            const targetTotalSeconds =
              parsed.hours * 3600 + parsed.minutes * 60 + (parsed.seconds || 0);
            const diff = currentTotalSeconds - targetTotalSeconds;

            // Trigger when target time arrives within 60s window
            if (diff >= 0 && diff <= 60) {
              const key = `${habit.id}_${todayISODate}_${targetTotalSeconds}_${reminder.id}`;
              if (this.triggeredKeysToday.has(key)) continue;

              this.triggeredKeysToday.add(key);

              const formattedTime = `${reminder.time}${reminder.seconds ? `:${String(reminder.seconds).padStart(2, '0')}` : ''} ${reminder.ampm}`;

              await this.triggerReminderAlert({
                habitId: habit.id,
                habitName: habit.name,
                habitColor: habit.color,
                reminderTime: formattedTime,
              });

              if (Platform.OS === 'android') {
                nativeAppBlocker.bringAppToFront?.(`tilestreak://reminder/${habit.id}`).catch(() => {});
              }

              return;
            }
          }
        } else if (habit.reminderTime) {
          const parsed = parseTimeString(habit.reminderTime);
          if (parsed) {
            const targetTotalSeconds =
              parsed.hours * 3600 + parsed.minutes * 60 + (parsed.seconds || 0);
            const diff = currentTotalSeconds - targetTotalSeconds;

            if (diff >= 0 && diff <= 60) {
              const key = `${habit.id}_${todayISODate}_${targetTotalSeconds}_legacy`;
              if (this.triggeredKeysToday.has(key)) continue;

              this.triggeredKeysToday.add(key);

              await this.triggerReminderAlert({
                habitId: habit.id,
                habitName: habit.name,
                habitColor: habit.color,
                reminderTime: habit.reminderTime,
              });

              if (Platform.OS === 'android') {
                nativeAppBlocker.bringAppToFront?.(`tilestreak://reminder/${habit.id}`).catch(() => {});
              }

              return;
            }
          }
        }
      }
    } catch (err) {
      console.warn('Error checking due reminders:', err);
    }
  }

  public async triggerReminderAlert(payload: ReminderAlertPayload): Promise<void> {
    this.activePayload = payload;

    // Fetch user settings to trigger preferred vibration & haptics & audio tune
    try {
      const settings = await settingsRepository.getSettings();
      if (settings.reminderSound) {
        audioService.playTune(settings.reminderTune || 'Default').catch(() => {});
      }
      if (settings.reminderVibration && settings.reminderVibrationPattern !== 'Off') {
        this.playVibration(settings.reminderVibrationPattern);
      } else {
        hapticsService.warning();
      }
    } catch {
      audioService.playTune('Default').catch(() => {});
      this.playVibration('Pulse');
    }

    this.notify();
  }

  public dismiss(): void {
    this.activePayload = null;
    this.notify();
  }

  public getActivePayload(): ReminderAlertPayload | null {
    return this.activePayload;
  }

  public playVibration(pattern: ReminderVibrationOption = 'Pulse'): void {
    if (pattern === 'Off') return;
    const timings = VIBRATION_PATTERNS[pattern] || VIBRATION_PATTERNS.Pulse;
    try {
      Vibration.vibrate(timings);
    } catch {
      // Fallback to haptics
    }
    hapticsService.warning();
  }

  private notify(): void {
    this.listeners.forEach((listener) => {
      try {
        listener(this.activePayload);
      } catch (err) {
        console.warn('ReminderAlertService notify error:', err);
      }
    });
  }
}

export const reminderAlertService = new ReminderAlertService();

