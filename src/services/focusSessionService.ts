import AsyncStorage from '@react-native-async-storage/async-storage';
import type * as NotificationsType from 'expo-notifications';
import { Platform } from 'react-native';
import { container } from '../core/di/container';
import { FocusSession } from '../core/domain/models/habit.model';
import { getTodayISODate } from '../core/services/date.utils';
import { focusBlocker } from './focusBlocker';
import { hapticsService } from './haptics';
import { syncWidgets } from './widgetSync';

const ACTIVE_FOCUS_SESSION_KEY = '@tilestreak_focus_active_v1';
const FOCUS_HISTORY_KEY = '@tilestreak_focus_history_v1';

let Notifications: typeof NotificationsType | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Notifications = require('expo-notifications');
} catch {
  // Safe fallback
}

export interface ActiveFocusSession {
  id: string;
  habitId: string;
  habitName: string;
  startedAt: number; // epoch ms
  endsAt: number; // epoch ms (when active)
  targetMinutes: number;
  targetSeconds?: number;
  isPaused: boolean;
  remainingMsWhenPaused?: number;
  notificationId?: string;
}

type FocusSessionListener = (session: ActiveFocusSession | null) => void;

class FocusSessionService {
  private activeSession: ActiveFocusSession | null = null;
  private isLoaded = false;
  private listeners: Set<FocusSessionListener> = new Set();

  constructor() {
    this.loadFromStorage();
  }

  private async loadFromStorage(): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(ACTIVE_FOCUS_SESSION_KEY);
      if (data) {
        const parsed = JSON.parse(data) as ActiveFocusSession;
        // Check if session has expired in the past while app was closed
        if (!parsed.isPaused && parsed.endsAt <= Date.now()) {
          // Expired session: clear it so no stale or random timer appears
          this.activeSession = null;
          await AsyncStorage.removeItem(ACTIVE_FOCUS_SESSION_KEY);
        } else {
          this.activeSession = parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load active focus session:', e);
    } finally {
      this.isLoaded = true;
      this.notifyListeners();
    }
  }

  public subscribe(listener: FocusSessionListener): () => void {
    this.listeners.add(listener);
    if (this.isLoaded) {
      listener(this.activeSession);
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((fn) => {
      try {
        fn(this.activeSession);
      } catch (err) {
        console.error('Error notifying focus session listener:', err);
      }
    });
  }

  private async persistActiveSession(): Promise<void> {
    try {
      if (this.activeSession) {
        await AsyncStorage.setItem(
          ACTIVE_FOCUS_SESSION_KEY,
          JSON.stringify(this.activeSession)
        );
      } else {
        await AsyncStorage.removeItem(ACTIVE_FOCUS_SESSION_KEY);
      }
    } catch (e) {
      console.error('Failed to persist active focus session:', e);
    }
    this.notifyListeners();
  }

  public async getActiveSession(): Promise<ActiveFocusSession | null> {
    if (!this.isLoaded) {
      await this.loadFromStorage();
    }
    return this.activeSession;
  }

  public async startSession(
    habitId: string,
    durationMinutesOrSeconds: number,
    habitName: string,
    isExactSeconds = false
  ): Promise<ActiveFocusSession> {
    // If a session is already active, clean it up or cancel its notification
    if (this.activeSession?.notificationId && Notifications) {
      try {
        await Notifications.cancelScheduledNotificationAsync(
          this.activeSession.notificationId
        );
      } catch {
        // ignore
      }
    }

    const totalSeconds = isExactSeconds
      ? Math.max(5, Math.round(durationMinutesOrSeconds))
      : Math.max(5, Math.round(durationMinutesOrSeconds * 60));

    const now = Date.now();
    const endsAt = now + totalSeconds * 1000;
    const sessionId = `focus_${now}_${Math.random().toString(36).substring(2, 7)}`;

    let notificationId: string | undefined;
    if (Platform.OS !== 'web' && Notifications) {
      try {
        notificationId = await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Focus Session Complete! 🎯',
            body: `You completed your focus time for ${habitName}. Your tile is filled! 🔥`,
            sound: true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(endsAt),
          },
        });
      } catch (err) {
        console.warn('Failed to schedule focus completion notification:', err);
      }
    }

    this.activeSession = {
      id: sessionId,
      habitId,
      habitName,
      startedAt: now,
      endsAt,
      targetMinutes: Math.max(1, Math.round(totalSeconds / 60)),
      targetSeconds: totalSeconds,
      isPaused: false,
      notificationId,
    };

    await this.persistActiveSession();
    await focusBlocker.start(endsAt, habitName);

    return this.activeSession;
  }

  public async pauseSession(): Promise<ActiveFocusSession | null> {
    if (!this.activeSession || this.activeSession.isPaused) {
      return this.activeSession;
    }

    const remainingMs = Math.max(0, this.activeSession.endsAt - Date.now());

    // Cancel completion notification while paused
    if (this.activeSession.notificationId && Notifications) {
      try {
        await Notifications.cancelScheduledNotificationAsync(
          this.activeSession.notificationId
        );
      } catch {
        // ignore
      }
    }

    this.activeSession = {
      ...this.activeSession,
      isPaused: true,
      remainingMsWhenPaused: remainingMs,
      notificationId: undefined,
    };

    await this.persistActiveSession();
    await focusBlocker.stop();

    return this.activeSession;
  }

  public async resumeSession(): Promise<ActiveFocusSession | null> {
    if (!this.activeSession || !this.activeSession.isPaused) {
      return this.activeSession;
    }

    const remainingMs = this.activeSession.remainingMsWhenPaused ?? 0;
    const now = Date.now();
    const newEndsAt = now + remainingMs;

    let notificationId: string | undefined;
    if (Platform.OS !== 'web' && Notifications) {
      try {
        notificationId = await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Focus Session Complete! 🎯',
            body: `You completed your focus time for ${this.activeSession.habitName}. Your tile is filled! 🔥`,
            sound: true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(newEndsAt),
          },
        });
      } catch (err) {
        console.warn('Failed to reschedule focus completion notification:', err);
      }
    }

    this.activeSession = {
      ...this.activeSession,
      isPaused: false,
      endsAt: newEndsAt,
      remainingMsWhenPaused: undefined,
      notificationId,
    };

    await this.persistActiveSession();
    await focusBlocker.start(newEndsAt);

    return this.activeSession;
  }

  public async finishSession(): Promise<{ completed: boolean; habitId: string }> {
    if (!this.activeSession) {
      return { completed: false, habitId: '' };
    }

    const session = this.activeSession;

    // Cancel notification
    if (session.notificationId && Notifications) {
      try {
        await Notifications.cancelScheduledNotificationAsync(session.notificationId);
      } catch {
        // ignore
      }
    }

    await focusBlocker.stop();

    // Mark habit tile as completed for today
    const todayStr = getTodayISODate();
    try {
      const habit = await container.habitRepository.getHabitById(session.habitId);
      if (habit) {
        const nextCompleted = { ...(habit.completedDates || {}) };
        nextCompleted[todayStr] = true;
        await container.habitRepository.saveHabit({
          ...habit,
          completedDates: nextCompleted,
        });
      }
    } catch (err) {
      console.error('Failed to mark habit done on focus session finish:', err);
    }

    // Save to focus history
    const historyItem: FocusSession = {
      id: session.id,
      habitId: session.habitId,
      habitName: session.habitName,
      startedAt: session.startedAt,
      endsAt: session.endsAt,
      targetMinutes: session.targetMinutes,
      completed: true,
      elapsedSeconds: Math.max(1, Math.round((session.endsAt - session.startedAt) / 1000)),
    };
    await this.appendHistory(historyItem);

    // Haptics & widget sync
    hapticsService.success();
    syncWidgets();

    this.activeSession = null;
    await this.persistActiveSession();

    return { completed: true, habitId: session.habitId };
  }

  public async quitSession(
    quitReason?: string,
    quitNotes?: string
  ): Promise<{
    completed: boolean;
    partialCredit: boolean;
    habitId: string;
  }> {
    if (!this.activeSession) {
      return { completed: false, partialCredit: false, habitId: '' };
    }

    const session = this.activeSession;
    const now = Date.now();

    // Cancel notification
    if (session.notificationId && Notifications) {
      try {
        await Notifications.cancelScheduledNotificationAsync(session.notificationId);
      } catch {
        // ignore
      }
    }

    await focusBlocker.stop();

    // Check partial credit
    let partialCredit = false;
    const elapsedMinutes = Math.floor((now - session.startedAt) / 60000);
    const elapsedSeconds = Math.max(1, Math.round((now - session.startedAt) / 1000));

    try {
      const habit = await container.habitRepository.getHabitById(session.habitId);
      if (habit && habit.focusConfig?.minMinutesForCredit) {
        if (elapsedMinutes >= habit.focusConfig.minMinutesForCredit) {
          partialCredit = true;
          const todayStr = getTodayISODate();
          const nextCompleted = { ...(habit.completedDates || {}) };
          nextCompleted[todayStr] = true;
          await container.habitRepository.saveHabit({
            ...habit,
            completedDates: nextCompleted,
          });
          syncWidgets();
        }
      }
    } catch (err) {
      console.error('Error calculating partial credit on quit:', err);
    }

    const historyItem: FocusSession = {
      id: session.id,
      habitId: session.habitId,
      habitName: session.habitName,
      startedAt: session.startedAt,
      endsAt: session.endsAt,
      targetMinutes: session.targetMinutes,
      stoppedAt: now,
      completed: partialCredit,
      quitReason: quitReason || 'Unspecified',
      quitNotes: quitNotes || '',
      elapsedSeconds,
    };
    await this.appendHistory(historyItem);

    this.activeSession = null;
    await this.persistActiveSession();

    return { completed: partialCredit, partialCredit, habitId: session.habitId };
  }

  public async getHistory(): Promise<FocusSession[]> {
    try {
      const raw = await AsyncStorage.getItem(FOCUS_HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private async appendHistory(session: FocusSession): Promise<void> {
    try {
      const existing = await this.getHistory();
      const updated = [session, ...existing.slice(0, 99)]; // Keep latest 100
      await AsyncStorage.setItem(FOCUS_HISTORY_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to append focus history:', e);
    }
  }
}

export const focusSessionService = new FocusSessionService();
