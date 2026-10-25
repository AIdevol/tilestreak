import { useCallback, useEffect, useState } from 'react';
import { container } from '../../core/di/container';
import { Habit, HabitReminder } from '../../core/domain/models/habit.model';
import { getTodayISODate } from '../../core/services/date.utils';
import { CreateHabitDTO } from '../../core/use-cases/create-habit.use-case';
import { UpdateHabitDTO } from '../../core/use-cases/update-habit.use-case';
import { getInitialSeedHabits } from '../../infrastructure/repositories/initial-seed.data';

export function useHabitsViewModel() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [archivedHabits, setArchivedHabits] = useState<Habit[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshData = useCallback(async () => {
    try {
      const all = await container.getHabitsUseCase.execute(true);
      setHabits(all.filter((h) => !h.isArchived));
      setArchivedHabits(all.filter((h) => h.isArchived));
    } catch (error) {
      console.error('Error refreshing habits:', error);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    container.getHabitsUseCase
      .execute(true)
      .then((all) => {
        if (isMounted) {
          setHabits(all.filter((h) => !h.isArchived));
          setArchivedHabits(all.filter((h) => h.isArchived));
          setIsLoading(false);
        }
      })
      .catch((error) => {
        console.error('Error initializing habits in ViewModel:', error);
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const toggleToday = useCallback(
    async (habitId: string) => {
      const todayStr = getTodayISODate();

      // Optimistic update
      setHabits((prev) =>
        prev.map((h) => {
          if (h.id !== habitId) return h;
          const nextCompleted = { ...h.completedDates };
          if (nextCompleted[todayStr]) {
            delete nextCompleted[todayStr];
          } else {
            nextCompleted[todayStr] = true;
          }
          return { ...h, completedDates: nextCompleted };
        })
      );

      try {
        await container.toggleHabitDayUseCase.execute(habitId, todayStr);
      } catch (error) {
        console.error('Failed to toggle habit today:', error);
        refreshData();
      }
    },
    [refreshData]
  );

  const toggleDate = useCallback(
    async (habitId: string, dateString: string) => {
      // Optimistic update
      setHabits((prev) =>
        prev.map((h) => {
          if (h.id !== habitId) return h;
          const nextCompleted = { ...h.completedDates };
          if (nextCompleted[dateString]) {
            delete nextCompleted[dateString];
          } else {
            nextCompleted[dateString] = true;
          }
          return { ...h, completedDates: nextCompleted };
        })
      );

      try {
        await container.toggleHabitDayUseCase.execute(habitId, dateString);
      } catch (error) {
        console.error('Failed to toggle habit date:', error);
        refreshData();
      }
    },
    [refreshData]
  );

  const createHabit = useCallback(
    async (dto: CreateHabitDTO) => {
      try {
        const created = await container.createHabitUseCase.execute(dto);
        setHabits((prev) => [created, ...prev]);
      } catch (error) {
        console.error('Failed to create habit:', error);
        refreshData();
      }
    },
    [refreshData]
  );

  const updateHabit = useCallback(
    async (dto: UpdateHabitDTO) => {
      try {
        const updated = await container.updateHabitUseCase.execute(dto);
        setHabits((prev) => prev.map((h) => (h.id === updated.id ? updated : h)));
        return updated;
      } catch (error) {
        console.error('Failed to update habit:', error);
        refreshData();
        return null;
      }
    },
    [refreshData]
  );

  const archiveHabit = useCallback(
    async (habitId: string) => {
      try {
        await container.archiveHabitUseCase.execute(habitId, true);
        refreshData();
      } catch (error) {
        console.error('Failed to archive habit:', error);
      }
    },
    [refreshData]
  );

  const restoreHabit = useCallback(
    async (habitId: string) => {
      try {
        await container.archiveHabitUseCase.execute(habitId, false);
        refreshData();
      } catch (error) {
        console.error('Failed to restore habit:', error);
      }
    },
    [refreshData]
  );

  const deleteHabit = useCallback(
    async (habitId: string) => {
      // Optimistic update
      setHabits((prev) => prev.filter((h) => h.id !== habitId));
      setArchivedHabits((prev) => prev.filter((h) => h.id !== habitId));

      try {
        await container.habitRepository.deleteHabit(habitId);
      } catch (error) {
        console.error('Failed to permanently delete habit:', error);
        refreshData();
      }
    },
    [refreshData]
  );

  const resetDemoData = useCallback(async () => {
    try {
      const seed = getInitialSeedHabits();
      await container.habitRepository.saveHabits(seed);
      setHabits(seed.filter((h) => !h.isArchived));
      setArchivedHabits(seed.filter((h) => h.isArchived));
    } catch (error) {
      console.error('Failed to reset demo habits:', error);
    }
  }, []);

  const clearAllHabits = useCallback(async () => {
    try {
      await container.habitRepository.saveHabits([]);
      setHabits([]);
      setArchivedHabits([]);
    } catch (error) {
      console.error('Failed to clear habits:', error);
    }
  }, []);

  const [isReorderMode, setIsReorderMode] = useState<boolean>(false);

  const reorderHabits = useCallback(
    async (orderedHabits: Habit[]) => {
      setHabits(orderedHabits);
      try {
        await container.reorderHabitsUseCase.execute(orderedHabits.map((h) => h.id));
      } catch (error) {
        console.error('Failed to save reordered habits:', error);
        refreshData();
      }
    },
    [refreshData]
  );

  const saveHabitNote = useCallback(
    async (habitId: string, dateString: string, noteText: string) => {
      // Optimistic update
      setHabits((prev) =>
        prev.map((h) => {
          if (h.id !== habitId) return h;
          const nextNotes = { ...(h.notes || {}) };
          if (!noteText.trim()) {
            delete nextNotes[dateString];
          } else {
            nextNotes[dateString] = noteText.trim();
          }
          return { ...h, notes: nextNotes };
        })
      );

      try {
        const habit = await container.habitRepository.getHabitById(habitId);
        if (habit) {
          const nextNotes = { ...(habit.notes || {}) };
          if (!noteText.trim()) {
            delete nextNotes[dateString];
          } else {
            nextNotes[dateString] = noteText.trim();
          }
          await container.habitRepository.saveHabit({ ...habit, notes: nextNotes });
        }
      } catch (error) {
        console.error('Failed to save habit note:', error);
        refreshData();
      }
    },
    [refreshData]
  );

  const updateHabitReminders = useCallback(
    async (habitId: string, reminders: HabitReminder[]) => {
      // Optimistic update
      setHabits((prev) =>
        prev.map((h) => (h.id === habitId ? { ...h, reminders } : h))
      );

      try {
        const habit = await container.habitRepository.getHabitById(habitId);
        if (habit) {
          await container.habitRepository.saveHabit({ ...habit, reminders });
        }
      } catch (error) {
        console.error('Failed to update habit reminders:', error);
        refreshData();
      }
    },
    [refreshData]
  );

  return {
    habits,
    archivedHabits,
    isLoading,
    isReorderMode,
    setIsReorderMode,
    reorderHabits,
    toggleToday,
    toggleDate,
    saveHabitNote,
    updateHabitReminders,
    createHabit,
    updateHabit,
    archiveHabit,
    restoreHabit,
    deleteHabit,
    resetDemoData,
    clearAllHabits,
    refreshData,
  };
}
