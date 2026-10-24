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
          this.inMemoryCache = parsed;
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
}
