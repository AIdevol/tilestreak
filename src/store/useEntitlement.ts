import { useEffect, useState } from 'react';
import { container } from '../core/di/container';
import { settingsRepository } from '../infrastructure/repositories/async-storage-settings.repository';
import { useStore } from './useStore';

export const FREE_HABIT_LIMIT = 4;
export const FREE_REMINDER_LIMIT = 1;

export function useEntitlement(activeHabitsCountOverride?: number) {
  const storePro = useStore((s) => s.settings.pro);
  const [repoPro, setRepoPro] = useState(false);
  const [internalCount, setInternalCount] = useState<number>(0);

  useEffect(() => {
    let mounted = true;
    settingsRepository.getSettings().then((s) => {
      if (mounted) setRepoPro(s.isPro);
    });
    const unsub = settingsRepository.subscribe((s) => {
      if (mounted) setRepoPro(s.isPro);
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    if (activeHabitsCountOverride !== undefined) {
      return;
    }
    let mounted = true;
    container.habitRepository.getHabits().then((habits) => {
      if (mounted) {
        setInternalCount(habits.filter((h) => !h.isArchived).length);
      }
    });
    return () => {
      mounted = false;
    };
  }, [activeHabitsCountOverride]);

  const activeCount =
    activeHabitsCountOverride !== undefined ? activeHabitsCountOverride : internalCount;
  const isPro = Boolean(storePro || repoPro);

  return {
    isPro,
    canAddHabit: isPro || activeCount < FREE_HABIT_LIMIT,
    freeHabitLimit: FREE_HABIT_LIMIT,
    freeReminderLimit: isPro ? 3 : FREE_REMINDER_LIMIT,
  };
}
