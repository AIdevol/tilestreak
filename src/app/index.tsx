import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DashboardEmptyState } from '../presentation/components/dashboard/DashboardEmptyState';
import { DashboardHeader } from '../presentation/components/dashboard/DashboardHeader';
import { FloatingActionButton } from '../presentation/components/dashboard/FloatingActionButton';
import { HabitCard } from '../presentation/components/dashboard/HabitCard';
import { AddHabitModal } from '../presentation/components/modals/AddHabitModal';
import { ArchiveModal } from '../presentation/components/modals/ArchiveModal';
import { SettingsModal } from '../presentation/components/modals/SettingsModal';
import { useHabitsViewModel } from '../presentation/hooks/useHabitsViewModel';
import { ThemeColors } from '../presentation/theme/colors';

export default function DashboardScreen() {
  const {
    habits,
    archivedHabits,
    isLoading,
    toggleToday,
    toggleDate,
    createHabit,
    archiveHabit,
    restoreHabit,
    resetDemoData,
    clearAllHabits,
  } = useHabitsViewModel();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.screenContainer}>
        {/* Header */}
        <DashboardHeader
          onOpenArchive={() => setIsArchiveModalOpen(true)}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
        />

        {/* Content Area: Loading vs Empty State vs Habits List */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4CAF50" />
          </View>
        ) : habits.length === 0 ? (
          <DashboardEmptyState onCreateHabit={() => setIsAddModalOpen(true)} />
        ) : (
          <>
            <ScrollView
              style={styles.scrollContainer}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}>
              <View style={styles.cardsList}>
                {habits.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    onToggleToday={toggleToday}
                    onToggleDate={toggleDate}
                  />
                ))}
              </View>
            </ScrollView>

            {/* Floating Action Button only shown when list has items */}
            <FloatingActionButton onPress={() => setIsAddModalOpen(true)} />
          </>
        )}

        {/* Modals */}
        <AddHabitModal
          visible={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={createHabit}
        />

        <ArchiveModal
          visible={isArchiveModalOpen}
          onClose={() => setIsArchiveModalOpen(false)}
          archivedHabits={archivedHabits}
          activeHabits={habits}
          onRestoreHabit={restoreHabit}
          onArchiveHabit={archiveHabit}
        />

        <SettingsModal
          visible={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          onResetDemoData={resetDemoData}
          onClearAllHabits={clearAllHabits}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ThemeColors.background,
  },
  screenContainer: {
    flex: 1,
    backgroundColor: ThemeColors.background,
    position: 'relative',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 100, // extra padding so FAB never covers the last card
  },
  cardsList: {
    flexDirection: 'column',
    gap: 12,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
