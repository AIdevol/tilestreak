import { NativeModules, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { buildGrid } from '../domain/grid';
import { currentStreak } from '../domain/streak';
import type { useStore } from '../store/useStore';

const { HabitWidgetModule } = NativeModules;

function getStoreState() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const store = require('../store/useStore').useStore as typeof useStore;
  return store.getState();
}

export function buildSnapshot() {
  const { habits, completions, today, settings } = getStoreState();
  return JSON.stringify({
    today,
    habits: habits
      .filter((h) => !h.isArchived)
      .slice(0, 4)
      .map((h) => {
        const done = new Set(Object.keys(completions[h.id] ?? {}));
        const cols = buildGrid({
          weeks: 17,
          today,
          startDate: h.startDate,
          done,
          weekStart: settings.weekStart,
        });
        return {
          id: h.id,
          name: h.name,
          color: h.color,
          doneToday: done.has(today),
          streak: currentStreak(h, done, today, settings.weekStart),
          grid: cols.map((c) =>
            c
              .map((x) => (x.state === 'done' ? 1 : x.state === 'missed' ? 0 : 2))
              .join(''),
          ),
        };
      }),
  });
}

export function syncWidgets() {
  const state = getStoreState();

  // Sync native Android home screen widget
  if (Platform.OS === 'android' && HabitWidgetModule?.updateWidgetData) {
    AsyncStorage.getItem('@tilestreak_widget_habit_id')
      .then((widgetHabitId) => {
        if (widgetHabitId) {
          const habit = state.habits.find((h) => h.id === widgetHabitId);
          if (habit) {
            const done = new Set(Object.keys(state.completions[habit.id] ?? {}));
            const streak = currentStreak(habit, done, state.today, state.settings.weekStart);
            const completedDates = state.completions[habit.id] ?? {};
            HabitWidgetModule.updateWidgetData(
              habit.id,
              habit.name,
              habit.color,
              streak,
              JSON.stringify(completedDates),
            ).catch(() => {});
          }
        }
      })
      .catch(() => {});
  }
}
