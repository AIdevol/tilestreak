import { Alert, NativeModules, Platform, ToastAndroid } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Habit } from '../core/domain/models/habit.model';
import { StreakCalculatorService } from '../core/services/streak-calculator.service';

const { HabitWidgetModule } = NativeModules;

export class HabitWidgetService {
  /**
   * Directly pins this habit as an interactive heatmap widget on the mobile home screen.
   */
  public static async pinWidget(habit: Habit): Promise<boolean> {
    const streak = StreakCalculatorService.calculate(habit);
    const completedDatesJson = JSON.stringify(habit.completedDates || {});
    const streakLabel = streak.streakLabel || `${streak.currentStreak} day streak`;
    const progressLabel = streak.progressLabel || (streak.currentStreak > 0 ? `🔥 ${streak.currentStreak}d` : '');
    const isCompletedToday = Boolean(streak.isCompletedToday);
    const freqType = habit.frequency?.type || 'daily';
    const targetDays = habit.frequency?.targetDaysPerWeek || 3;
    const tintColor = habit.tintColor || `${habit.color}25`;
    const icon = habit.icon || 'book';

    // Save to AsyncStorage for app-level reference
    try {
      await AsyncStorage.setItem('@tilestreak_widget_habit_id', habit.id);
      await AsyncStorage.setItem('@tilestreak_widget_habit_name', habit.name);
      await AsyncStorage.setItem('@tilestreak_widget_habit_color', habit.color);
    } catch {
      // ignore
    }

    // Call native Android widget pinning
    if (Platform.OS === 'android') {
      if (HabitWidgetModule?.pinHabitWidget) {
        try {
          const pinned = await HabitWidgetModule.pinHabitWidget(
            habit.id,
            habit.name,
            habit.color,
            tintColor,
            icon,
            streak.currentStreak,
            streakLabel,
            progressLabel,
            isCompletedToday,
            freqType,
            targetDays,
            completedDatesJson
          );
          if (pinned) {
            ToastAndroid.show(`Adding "${habit.name}" widget to Home screen...`, ToastAndroid.SHORT);
          } else {
            ToastAndroid.show(
              `"${habit.name}" set as active widget! Touch & hold Home Screen to place it.`,
              ToastAndroid.LONG
            );
          }
          return Boolean(pinned);
        } catch (err) {
          console.warn('Native pinHabitWidget failed:', err);
          ToastAndroid.show(`"${habit.name}" widget ready on Home screen`, ToastAndroid.SHORT);
          return false;
        }
      } else {
        ToastAndroid.show(
          `"${habit.name}" set as active widget! Touch & hold Home Screen to place it.`,
          ToastAndroid.LONG
        );
        return true;
      }
    } else if (Platform.OS === 'ios') {
      Alert.alert(
        'Add to iOS Home Screen',
        `"${habit.name}" is set as your active widget!\n\nTo display it on iOS:\n1. Touch & hold any empty area on your iPhone Home Screen until the apps jiggle.\n2. Tap the "+" button in the top corner.\n3. Search for "Tilestreak" and tap "Add Widget".`
      );
      return true;
    }

    return false;
  }

  /**
   * Updates widget data in background whenever habit completions change.
   */
  public static async syncWidget(habit: Habit): Promise<void> {
    const streak = StreakCalculatorService.calculate(habit);
    const completedDatesJson = JSON.stringify(habit.completedDates || {});
    const streakLabel = streak.streakLabel || `${streak.currentStreak} day streak`;
    const progressLabel = streak.progressLabel || (streak.currentStreak > 0 ? `🔥 ${streak.currentStreak}d` : '');
    const isCompletedToday = Boolean(streak.isCompletedToday);
    const freqType = habit.frequency?.type || 'daily';
    const targetDays = habit.frequency?.targetDaysPerWeek || 3;
    const tintColor = habit.tintColor || `${habit.color}25`;
    const icon = habit.icon || 'book';

    if (Platform.OS === 'android' && HabitWidgetModule?.updateWidgetData) {
      try {
        await HabitWidgetModule.updateWidgetData(
          habit.id,
          habit.name,
          habit.color,
          tintColor,
          icon,
          streak.currentStreak,
          streakLabel,
          progressLabel,
          isCompletedToday,
          freqType,
          targetDays,
          completedDatesJson
        );
      } catch {
        // ignore
      }
    }
  }

  /**
   * Syncs the habit to the home widget if it is currently the active pinned habit.
   */
  public static async syncHabitIfActive(habit: Habit): Promise<void> {
    try {
      const activeId = await AsyncStorage.getItem('@tilestreak_widget_habit_id');
      if (!activeId || activeId === habit.id) {
        await this.syncWidget(habit);
      }
    } catch {
      // ignore
    }
  }

  /**
   * Checks if the home widget was toggled directly from the launcher while the app was inactive,
   * and synchronizes the toggle back to the app's database.
   */
  public static async checkAndApplyPendingWidgetToggle(
    habits: Habit[],
    onToggle: (habitId: string, dateStr: string) => Promise<void>
  ): Promise<void> {
    if (Platform.OS === 'android' && HabitWidgetModule?.checkPendingToggle) {
      try {
        const pending = await HabitWidgetModule.checkPendingToggle();
        if (pending?.hasPendingToggle && pending?.habitId && pending?.date) {
          const habit = habits.find((h) => h.id === pending.habitId);
          if (habit) {
            const isCurrentlyDoneInApp = Boolean(habit.completedDates[pending.date]);
            if (isCurrentlyDoneInApp !== pending.isCompleted) {
              await onToggle(pending.habitId, pending.date);
            }
          }
        }
      } catch {
        // ignore
      }
    }
  }
}
