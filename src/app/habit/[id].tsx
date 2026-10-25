import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useHabitsViewModel } from '../../presentation/hooks/useHabitsViewModel';
import { HabitDetailScreen } from '../../presentation/screens/HabitDetailScreen';
import { ThemeColors } from '../../presentation/theme/colors';

export default function HabitDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { habits, isLoading, toggleToday, toggleDate, updateHabit } = useHabitsViewModel();

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </SafeAreaView>
    );
  }

  const habit = habits.find((h) => h.id === id);

  if (!habit) {
    return (
      <SafeAreaView style={styles.notFoundContainer}>
        <Text style={styles.notFoundTitle}>Habit Not Found</Text>
        <Text style={styles.notFoundSubtitle}>
          The habit you are looking for may have been archived or removed.
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backButton}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <HabitDetailScreen
      habit={habit}
      onToggleToday={toggleToday}
      onToggleDate={toggleDate}
      onUpdateHabit={updateHabit}
    />
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: ThemeColors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFoundContainer: {
    flex: 1,
    backgroundColor: ThemeColors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  notFoundTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: ThemeColors.textPrimary,
    marginBottom: 8,
  },
  notFoundSubtitle: {
    fontSize: 14,
    color: ThemeColors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: ThemeColors.cardBackground,
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: ThemeColors.textPrimary,
  },
});
