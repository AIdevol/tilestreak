import AsyncStorage from '@react-native-async-storage/async-storage';
import { Habit } from '../../core/domain/models/habit.model';
import { IHabitRepository } from '../../core/domain/repositories/habit-repository.interface';

const STORAGE_KEY = '@tilestreak_habits_v1';

export class AsyncStorageHabitRepository implements IHabitRepository {
  private inMemoryCache: Habit[] | null = null;

  public async getHabits(): Promise<Habit[]> {
    if (this.inMemoryCache !== null) {
      return [...this.inMemoryCache];
    }

    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored !== null) {
        const parsed: any[] = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const seen = new Set<string>();
          const sanitized: Habit[] = parsed
            .filter((h) => h && typeof h === 'object' && Boolean(h.id))
            .map((h) => ({
              ...h,
              id: String(h.id),
              name: String(h.name || 'Untitled Habit'),
              color: h.color || '#4CAF50',
              tintColor: h.tintColor || 'rgba(76, 175, 80, 0.15)',
              icon: h.icon || h.iconValue || 'book',
              frequency: h.frequency && typeof h.frequency === 'object' && h.frequency.type
                ? h.frequency
                : { type: h.frequencyType === 'weekly' ? 'weekly' : 'daily' },
              completedDates: h.completedDates && typeof h.completedDates === 'object'
                ? h.completedDates
                : {},
              frozenDates: h.frozenDates && typeof h.frozenDates === 'object'
                ? h.frozenDates
                : {},
              isArchived: Boolean(h.isArchived),
            }))
            .filter((h) => {
              if (seen.has(h.id)) return false;
              seen.add(h.id);
              return true;
            });

          this.inMemoryCache = sanitized;
          return [...this.inMemoryCache];
        }
      }

      this.inMemoryCache = [];
      return [];
    } catch (error) {
      console.warn('Failed to load habits from AsyncStorage:', error);
      this.inMemoryCache = [];
      return [];
    }
  }

  public async getHabitById(id: string): Promise<Habit | null> {
    const habits = await this.getHabits();
    return habits.find((h) => h.id === id) ?? null;
  }

  public async saveHabit(habit: Habit): Promise<void> {
    const habits = await this.getHabits();
    const remaining = habits.filter((h) => h.id !== habit.id);
    const updated = [habit, ...remaining];
    await this.saveHabits(updated);
  }

  public async saveHabits(habits: Habit[]): Promise<void> {
    const seen = new Set<string>();
    const unique = habits.filter((h) => {
      if (!h || !h.id) return false;
      const idStr = String(h.id);
      if (seen.has(idStr)) return false;
      seen.add(idStr);
      return true;
    });
    this.inMemoryCache = [...unique];
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(unique));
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
