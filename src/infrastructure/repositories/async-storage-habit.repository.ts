import AsyncStorage from '@react-native-async-storage/async-storage';
import { Habit } from '../../core/domain/models/habit.model';
import { IHabitRepository } from '../../core/domain/repositories/habit-repository.interface';
import { getInitialSeedHabits } from './initial-seed.data';

const STORAGE_KEY = '@tilestreak_habits_v1';

export class AsyncStorageHabitRepository implements IHabitRepository {
  private inMemoryCache: Habit[] | null = null;

  public async getHabits(): Promise<Habit[]> {
    if (this.inMemoryCache !== null) {
      return [...this.inMemoryCache];
    }

    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: Habit[] = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const initial = getInitialSeedHabits();
          const seedMap = new Map(initial.map((h) => [h.id, h]));
          const existingIds = new Set(parsed.map((h) => h.id));
          const hasAnyArchived = parsed.some((h) => h.isArchived);

          let merged = parsed.map((h) => {
            let updated = h;
            if (!updated.notes && seedMap.get(h.id)?.notes) {
              updated = { ...updated, notes: seedMap.get(h.id)?.notes };
            }
            if ((!updated.reminders || updated.reminders.length === 0) && seedMap.get(h.id)?.reminders) {
              updated = { ...updated, reminders: seedMap.get(h.id)?.reminders };
            }
            return updated;
          });

          if (!hasAnyArchived) {
            const seedArchived = initial.filter((h) => h.isArchived && !existingIds.has(h.id));
            merged = [...merged, ...seedArchived];
          }

          this.inMemoryCache = merged;
          return [...this.inMemoryCache];
        }
      }

      // Seed if empty
      const initial = getInitialSeedHabits();
      await this.saveHabits(initial);
      return initial;
    } catch (error) {
      console.warn('Failed to load habits from AsyncStorage, using initial seed:', error);
      const initial = getInitialSeedHabits();
      this.inMemoryCache = initial;
      return initial;
    }
  }

  public async getHabitById(id: string): Promise<Habit | null> {
    const habits = await this.getHabits();
    return habits.find((h) => h.id === id) ?? null;
  }

  public async saveHabit(habit: Habit): Promise<void> {
    const habits = await this.getHabits();
    const index = habits.findIndex((h) => h.id === habit.id);

    let updated: Habit[];
    if (index >= 0) {
      updated = [...habits];
      updated[index] = habit;
    } else {
      updated = [habit, ...habits];
    }

    await this.saveHabits(updated);
  }

  public async saveHabits(habits: Habit[]): Promise<void> {
    this.inMemoryCache = [...habits];
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
    } catch (error) {
      console.warn('Failed to persist habits to AsyncStorage:', error);
    }
  }

  public async deleteHabit(id: string): Promise<void> {
    const habits = await this.getHabits();
    const filtered = habits.filter((h) => h.id !== id);
    await this.saveHabits(filtered);
  }

  public async reorderHabits(orderedIds: string[]): Promise<void> {
    const habits = await this.getHabits();
    const habitMap = new Map(habits.map((h) => [h.id, h]));
    const reordered: Habit[] = [];

    for (let i = 0; i < orderedIds.length; i++) {
      const id = orderedIds[i];
      const h = habitMap.get(id);
      if (h) {
        reordered.push({ ...h, order: i });
        habitMap.delete(id);
      }
    }

    // Append any remaining habits not present in orderedIds
    for (const remaining of habitMap.values()) {
      reordered.push(remaining);
    }

    await this.saveHabits(reordered);
  }
}
