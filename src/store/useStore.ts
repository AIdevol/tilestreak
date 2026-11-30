import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { todayKey } from '../domain/periods';
import type { Completion, Habit, Reminder, Settings } from '../domain/types';
import { hapticsService } from '../services/haptics';
import { audioService } from '../services/audioService';
import { rescheduleAll } from '../services/notifications';
import { syncWidgets } from '../services/widgetSync';

const STORAGE_KEYS = {
  HABITS: '@tilestreak/habits_v2',
  COMPLETIONS: '@tilestreak/completions_v2',
  REMINDERS: '@tilestreak/reminders_v2',
  SETTINGS: '@tilestreak/settings_v2',
};

const DEFAULT_SETTINGS: Settings = {
  weekStart: 'monday',
  theme: 'system',
  haptics: true,
  onboarded: true,
  pro: false,
  checkInEnabled: true,
  checkInTime: '21:00',
};

interface State {
  ready: boolean;
  today: string;
  settings: Settings;
  habits: Habit[];
  completions: Record<string, Record<string, Completion>>; // habitId -> date -> row
  reminders: Reminder[];
  draft: Partial<Habit> | null;

  init(): Promise<void>;
  refreshToday(): void;
  toggleCompletion(habitId: string, date: string): void;
  saveNote(habitId: string, date: string, note: string | null): void;
  setDraft(patch: Partial<Habit> | null): void;
  saveHabit(): string;
  archiveHabit(id: string): void;
  restoreHabit(id: string): void;
  deleteHabit(id: string): void;
  reorderHabits(idsInOrder: string[]): void;
  setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void;
  upsertReminder(r: Reminder): void;
  deleteReminder(id: string): void;
  mergeWithBackup(backupHabits: Habit[], backupCompletions?: Completion[]): void;
  replaceWithBackup(backupHabits: Habit[], backupCompletions?: Completion[]): void;
}

export const useStore = create<State>((set, get) => ({
  ready: false,
  today: todayKey(),
  settings: DEFAULT_SETTINGS,
  habits: [],
  completions: {},
  reminders: [],
  draft: null,

  async init() {
    try {
      const [savedHabits, savedCompletions, savedReminders, savedSettings] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.HABITS),
        AsyncStorage.getItem(STORAGE_KEYS.COMPLETIONS),
        AsyncStorage.getItem(STORAGE_KEYS.REMINDERS),
        AsyncStorage.getItem(STORAGE_KEYS.SETTINGS),
      ]);

      const habits: Habit[] = savedHabits ? JSON.parse(savedHabits) : [];
      const completions: Record<string, Record<string, Completion>> = savedCompletions
        ? JSON.parse(savedCompletions)
        : {};

      const reminders: Reminder[] = savedReminders ? JSON.parse(savedReminders) : [];
      const settings: Settings = savedSettings
        ? { ...DEFAULT_SETTINGS, ...JSON.parse(savedSettings) }
        : DEFAULT_SETTINGS;

      try {
        const repoSettingsStr = await AsyncStorage.getItem('@tilestreak_settings_v1');
        if (repoSettingsStr) {
          const parsedRepo = JSON.parse(repoSettingsStr);
          if (parsedRepo.isPro) {
            settings.pro = true;
          }
        }
      } catch {}

      set({
        ready: true,
        today: todayKey(),
        habits,
        completions,
        reminders,
        settings,
      });

      rescheduleAll().catch(() => {});
      syncWidgets();
    } catch (err) {
      console.warn('Store init error:', err);
      set({
        ready: true,
        today: todayKey(),
        habits: [],
        settings: DEFAULT_SETTINGS,
      });
    }
  },

  refreshToday() {
    set({ today: todayKey() });
  },

  toggleCompletion(habitId, date) {
    if (date > get().today) return; // future days are locked

    const habitCompletions = { ...(get().completions[habitId] ?? {}) };
    const has = habitCompletions[date];

    if (has) {
      delete habitCompletions[date];
    } else {
      habitCompletions[date] = {
        habitId,
        date,
        note: null,
        createdAt: new Date().toISOString(),
      };
    }

    const updatedCompletions = {
      ...get().completions,
      [habitId]: habitCompletions,
    };

    set({ completions: updatedCompletions });
    AsyncStorage.setItem(STORAGE_KEYS.COMPLETIONS, JSON.stringify(updatedCompletions)).catch(() => {});

    if (!has) {
      if (get().settings.haptics) {
        hapticsService.success();
      }
      audioService.playTileTapSound().catch(() => {});
    } else if (get().settings.haptics) {
      hapticsService.light();
    }

    rescheduleAll().catch(() => {});
    syncWidgets();
  },

  saveNote(habitId, date, note) {
    const habitCompletions = { ...(get().completions[habitId] ?? {}) };
    if (!habitCompletions[date]) {
      habitCompletions[date] = {
        habitId,
        date,
        note,
        createdAt: new Date().toISOString(),
      };
    } else {
      habitCompletions[date] = {
        ...habitCompletions[date],
        note,
      };
    }

    const updatedCompletions = {
      ...get().completions,
      [habitId]: habitCompletions,
    };

    set({ completions: updatedCompletions });
    AsyncStorage.setItem(STORAGE_KEYS.COMPLETIONS, JSON.stringify(updatedCompletions)).catch(() => {});
  },

  setDraft(patch) {
    if (patch === null) {
      set({ draft: null });
    } else {
      set((s) => ({ draft: { ...s.draft, ...patch } }));
    }
  },

  saveHabit() {
    const draft = get().draft;
    if (!draft || !draft.name) return '';

    const isEdit = !!draft.id;
    const habitId = draft.id || `habit_${Date.now()}`;

    const newHabit: Habit = {
      id: habitId,
      name: draft.name.trim(),
      description: draft.description ?? '',
      iconType: draft.iconType ?? 'symbol',
      iconValue: draft.iconValue ?? 'book',
      color: draft.color ?? '#4CAF50',
      frequencyType: draft.frequencyType ?? 'daily',
      frequencyCount: draft.frequencyCount ?? 1,
      startDate: draft.startDate ?? todayKey(),
      sortOrder: draft.sortOrder ?? get().habits.length,
      isArchived: draft.isArchived ?? false,
      archivedAt: draft.archivedAt ?? null,
      createdAt: draft.createdAt ?? new Date().toISOString(),
    };

    let updatedHabits: Habit[];
    if (isEdit) {
      updatedHabits = get().habits.map((h) => (h.id === habitId ? newHabit : h));
    } else {
      updatedHabits = [...get().habits, newHabit];
    }

    set({ habits: updatedHabits, draft: null });
    AsyncStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify(updatedHabits)).catch(() => {});

    rescheduleAll().catch(() => {});
    syncWidgets();
    return habitId;
  },

  archiveHabit(id) {
    const updatedHabits = get().habits.map((h) =>
      h.id === id ? { ...h, isArchived: true, archivedAt: new Date().toISOString() } : h,
    );
    set({ habits: updatedHabits });
    AsyncStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify(updatedHabits)).catch(() => {});
    rescheduleAll().catch(() => {});
    syncWidgets();
  },

  restoreHabit(id) {
    const updatedHabits = get().habits.map((h) =>
      h.id === id ? { ...h, isArchived: false, archivedAt: null } : h,
    );
    set({ habits: updatedHabits });
    AsyncStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify(updatedHabits)).catch(() => {});
    rescheduleAll().catch(() => {});
    syncWidgets();
  },

  deleteHabit(id) {
    const updatedHabits = get().habits.filter((h) => h.id !== id);
    const updatedCompletions = { ...get().completions };
    delete updatedCompletions[id];
    const updatedReminders = get().reminders.filter((r) => r.habitId !== id);

    set({
      habits: updatedHabits,
      completions: updatedCompletions,
      reminders: updatedReminders,
    });

    AsyncStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify(updatedHabits)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.COMPLETIONS, JSON.stringify(updatedCompletions)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.REMINDERS, JSON.stringify(updatedReminders)).catch(() => {});

    rescheduleAll().catch(() => {});
    syncWidgets();
  },

  reorderHabits(idsInOrder) {
    const map = new Map(get().habits.map((h) => [h.id, h]));
    const updatedHabits: Habit[] = [];

    idsInOrder.forEach((id, index) => {
      const item = map.get(id);
      if (item) {
        updatedHabits.push({ ...item, sortOrder: index });
        map.delete(id);
      }
    });

    // Append any remaining (e.g. archived)
    map.forEach((item) => updatedHabits.push(item));

    set({ habits: updatedHabits });
    AsyncStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify(updatedHabits)).catch(() => {});
    syncWidgets();
  },

  setSetting(key, value) {
    const updatedSettings = { ...get().settings, [key]: value };
    set({ settings: updatedSettings });
    AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updatedSettings)).catch(() => {});

    if (key === 'pro') {
      AsyncStorage.getItem('@tilestreak_settings_v1')
        .then((stored) => {
          const parsed = stored ? JSON.parse(stored) : {};
          parsed.isPro = Boolean(value);
          return AsyncStorage.setItem('@tilestreak_settings_v1', JSON.stringify(parsed));
        })
        .catch(() => {});
    }

    if (key === 'checkInEnabled' || key === 'checkInTime') {
      rescheduleAll().catch(() => {});
    }
  },

  upsertReminder(r) {
    const exists = get().reminders.some((rem) => rem.id === r.id);
    const updatedReminders = exists
      ? get().reminders.map((rem) => (rem.id === r.id ? r : rem))
      : [...get().reminders, r];

    set({ reminders: updatedReminders });
    AsyncStorage.setItem(STORAGE_KEYS.REMINDERS, JSON.stringify(updatedReminders)).catch(() => {});
    rescheduleAll().catch(() => {});
  },

  deleteReminder(id) {
    const updatedReminders = get().reminders.filter((r) => r.id !== id);
    set({ reminders: updatedReminders });
    AsyncStorage.setItem(STORAGE_KEYS.REMINDERS, JSON.stringify(updatedReminders)).catch(() => {});
    rescheduleAll().catch(() => {});
  },

  mergeWithBackup(backupHabits, backupCompletions = []) {
    const existingMap = new Map(get().habits.map((h) => [h.id, h]));
    for (const h of backupHabits) {
      if (!existingMap.has(h.id)) {
        existingMap.set(h.id, h);
      }
    }

    const updatedCompletions = { ...get().completions };
    for (const c of backupCompletions) {
      if (!updatedCompletions[c.habitId]) {
        updatedCompletions[c.habitId] = {};
      }
      if (!updatedCompletions[c.habitId][c.date]) {
        updatedCompletions[c.habitId][c.date] = c;
      }
    }

    const updatedHabits = Array.from(existingMap.values());
    set({ habits: updatedHabits, completions: updatedCompletions });

    AsyncStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify(updatedHabits)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.COMPLETIONS, JSON.stringify(updatedCompletions)).catch(() => {});
    rescheduleAll().catch(() => {});
    syncWidgets();
  },

  replaceWithBackup(backupHabits, backupCompletions = []) {
    const updatedCompletions: Record<string, Record<string, Completion>> = {};
    for (const c of backupCompletions) {
      if (!updatedCompletions[c.habitId]) {
        updatedCompletions[c.habitId] = {};
      }
      updatedCompletions[c.habitId][c.date] = c;
    }

    set({ habits: backupHabits, completions: updatedCompletions });
    AsyncStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify(backupHabits)).catch(() => {});
    AsyncStorage.setItem(STORAGE_KEYS.COMPLETIONS, JSON.stringify(updatedCompletions)).catch(() => {});
    rescheduleAll().catch(() => {});
    syncWidgets();
  },
}));
