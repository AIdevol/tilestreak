import { useCallback, useEffect, useState } from 'react';
import { container } from '../../core/di/container';
import { Habit, HabitReminder } from '../../core/domain/models/habit.model';
import { getTodayISODate } from '../../core/services/date.utils';
import { CreateHabitDTO } from '../../core/use-cases/create-habit.use-case';
import { UpdateHabitDTO } from '../../core/use-cases/update-habit.use-case';
import { getInitialSeedHabits } from '../../infrastructure/repositories/initial-seed.data';
import { ensurePermission, rescheduleAll } from '../../services/notifications';
import { HabitWidgetService } from '../../services/habitWidgetService';
import { audioService } from '../../services/audioService';
import { hapticsService } from '../../services/haptics';
import { settingsRepository } from '../../infrastructure/repositories/async-storage-settings.repository';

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
          const activeHabits = all.filter((h) => !h.isArchived);
          setHabits(activeHabits);
          setArchivedHabits(all.filter((h) => h.isArchived));
          setIsLoading(false);
          if (activeHabits.length > 0) {
            HabitWidgetService.syncHabitIfActive(activeHabits[0]).catch(() => {});
          }
          HabitWidgetService.checkAndApplyPendingWidgetToggle(all, async (id, dt) => {
            await container.toggleHabitDayUseCase.execute(id, dt);
            refreshData();
          }).catch(() => {});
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
  }, [refreshData]);

  const toggleToday = useCallback(
    async (habitId: string) => {
      const todayStr = getTodayISODate();
      let updatedHabit: Habit | null = null;
      let isCompletedNow = false;

      // Optimistic update
      setHabits((prev) => {
        const next = prev.map((h) => {
          if (h.id !== habitId) return h;
          const nextCompleted = { ...h.completedDates };
          if (nextCompleted[todayStr]) {
            delete nextCompleted[todayStr];
            isCompletedNow = false;
          } else {
            nextCompleted[todayStr] = true;
            isCompletedNow = true;
          }
          const updated = { ...h, completedDates: nextCompleted };
          updatedHabit = updated;
          return updated;
        });

        // Trigger musical & haptic feedback on completion
        if (isCompletedNow) {
          const activeHabits = next.filter((h) => !h.isArchived);
          const completedCount = activeHabits.filter((h) => h.completedDates[todayStr]).length;
          const allCompleted = activeHabits.length > 0 && completedCount === activeHabits.length;

          hapticsService.success();
          settingsRepository.getSettings().then((s) => {
            if (s.tileSound !== false) {
              if (allCompleted) {
                audioService.playAllHabitsCompleteSound().catch(() => {});
              } else {
                audioService.playTileTapSound(completedCount - 1).catch(() => {});
              }
            }
          });
        } else {
          hapticsService.light();
        }

        return next;
      });

      if (updatedHabit) {
        HabitWidgetService.syncHabitIfActive(updatedHabit).catch(() => {});
      }

      try {
        await container.toggleHabitDayUseCase.execute(habitId, todayStr);
        rescheduleAll().catch(() => {});
      } catch (error) {
        console.error('Failed to toggle habit today:', error);
        refreshData();
      }
    },
    [refreshData]
  );

  const toggleDate = useCallback(
    async (habitId: string, dateString: string) => {
      let updatedHabit: Habit | null = null;
      let isCompletedNow = false;

      // Optimistic update
      setHabits((prev) => {
        const next = prev.map((h) => {
          if (h.id !== habitId) return h;
          const nextCompleted = { ...h.completedDates };
          if (nextCompleted[dateString]) {
            delete nextCompleted[dateString];
            isCompletedNow = false;
          } else {
            nextCompleted[dateString] = true;
            isCompletedNow = true;
          }
          const updated = { ...h, completedDates: nextCompleted };
          updatedHabit = updated;
          return updated;
        });

        if (isCompletedNow) {
          hapticsService.success();
          settingsRepository.getSettings().then((s) => {
            if (s.tileSound !== false) {
              audioService.playTileTapSound().catch(() => {});
            }
          });
        } else {
          hapticsService.light();
        }

        return next;
      });

      if (updatedHabit) {
        HabitWidgetService.syncHabitIfActive(updatedHabit).catch(() => {});
      }

      try {
        await container.toggleHabitDayUseCase.execute(habitId, dateString);
        rescheduleAll().catch(() => {});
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
        HabitWidgetService.syncHabitIfActive(created).catch(() => {});
        if (created.reminders?.length || created.reminderTime || created.focusConfig?.startTime) {
          await ensurePermission();
        }
        rescheduleAll().catch(() => {});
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
        HabitWidgetService.syncHabitIfActive(updated).catch(() => {});
        if (updated.reminders?.length || updated.reminderTime || updated.focusConfig?.startTime) {
          await ensurePermission();
        }
        rescheduleAll().catch(() => {});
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
        rescheduleAll().catch(() => {});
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
        rescheduleAll().catch(() => {});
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
        rescheduleAll().catch(() => {});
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
      rescheduleAll().catch(() => {});
    } catch (error) {
      console.error('Failed to reset demo habits:', error);
    }
  }, []);

  const clearAllHabits = useCallback(async () => {
    try {
      await container.habitRepository.saveHabits([]);
      setHabits([]);
      setArchivedHabits([]);
      rescheduleAll().catch(() => {});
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
          await ensurePermission();
          await rescheduleAll();
        }
      } catch (error) {
        console.error('Failed to update habit reminders:', error);
        refreshData();
      }
    },
    [refreshData]
  );

  const mergeBackupHabits = useCallback(
    async (importedHabits: Habit[]) => {
      try {
        const allCurrent = await container.habitRepository.getHabits();
        const currentMap = new Map(allCurrent.map((h) => [h.id, h]));

        for (const imported of importedHabits) {
          if (currentMap.has(imported.id)) {
            const existing = currentMap.get(imported.id)!;
            const mergedCompleted = {
              ...(imported.completedDates || {}),
              ...(existing.completedDates || {}),
            };
            const mergedNotes = {
              ...(imported.notes || {}),
              ...(existing.notes || {}),
            };
            currentMap.set(imported.id, {
              ...existing,
              completedDates: mergedCompleted,
              notes: mergedNotes,
            });
          } else {
            currentMap.set(imported.id, imported);
          }
        }

        const mergedList = Array.from(currentMap.values());
        await container.habitRepository.saveHabits(mergedList);
        await refreshData();
        rescheduleAll().catch(() => {});
      } catch (error) {
        console.error('Failed to merge backup habits:', error);
      }
    },
    [refreshData]
  );

  const replaceWithBackupHabits = useCallback(
    async (importedHabits: Habit[]) => {
      try {
        await container.habitRepository.saveHabits(importedHabits);
        await refreshData();
        rescheduleAll().catch(() => {});
      } catch (error) {
        console.error('Failed to replace backup habits:', error);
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
    mergeBackupHabits,
    replaceWithBackupHabits,
    refreshData,
  };
}
