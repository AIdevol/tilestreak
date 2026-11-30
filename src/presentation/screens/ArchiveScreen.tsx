import React, { useState } from 'react';
import {
  LayoutAnimation,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Habit } from '../../core/domain/models/habit.model';
import {
  ArchiveIcon,
  ChevronLeftIcon,
  LockIcon,
  RenderHabitIcon,
  TrashIcon,
} from '../components/common/SvgIcons';
import { useHabitsViewModel } from '../hooks/useHabitsViewModel';
import { useSettingsViewModel } from '../hooks/useSettingsViewModel';
import { useThemeColors } from '../theme/ThemeContext';
import { HeroModal } from '../components/modals/HeroModal';
import { hapticsService } from '../../services/haptics';

export function ArchiveScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { archivedHabits, restoreHabit, deleteHabit } = useHabitsViewModel();
  const { settings } = useSettingsViewModel();
  const [modalHabit, setModalHabit] = useState<{ habit: Habit; action: 'restore' | 'delete' } | null>(null);

  const handleRestore = (habit: Habit) => {
    hapticsService.light();
    if (!settings.isPro) {
      router.push('/paywall');
      return;
    }
    setModalHabit({ habit, action: 'restore' });
  };

  const handleDeletePermanently = (habit: Habit) => {
    hapticsService.warning();
    setModalHabit({ habit, action: 'delete' });
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={[styles.backButton, { backgroundColor: colors.buttonBackground }]}>
            <ChevronLeftIcon size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Archived habits</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) },
          ]}
          showsVerticalScrollIndicator={false}>
          {archivedHabits.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={[styles.emptyIconBubble, { backgroundColor: colors.buttonBackground }]}>
                <ArchiveIcon size={28} color={colors.textSecondary} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Archived Habits</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Habits you archive will appear here.
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.cardGroup,
                { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
              ]}>
              {archivedHabits.map((habit, index) => {
                const isFirst = index === 0;
                const completionCount = Object.keys(habit.completedDates || {}).length;

                return (
                  <View
                    key={habit.id}
                    style={[
                      styles.row,
                      !isFirst && [styles.rowBorder, { borderTopColor: colors.borderSubtle }],
                    ]}>
                    {/* Habit icon */}
                    <View
                      style={[
                        styles.iconBubble,
                        { backgroundColor: habit.tintColor || 'rgba(76, 175, 80, 0.16)' },
                      ]}>
                      <RenderHabitIcon
                        icon={habit.icon}
                        size={22}
                        color={habit.color || '#4CAF50'}
                      />
                    </View>

                    {/* Title & Stats */}
                    <View style={styles.textContainer}>
                      <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
                        {habit.name}
                      </Text>
                      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                        {completionCount} {completionCount === 1 ? 'completion' : 'completions'}
                      </Text>
                    </View>

                    {/* Actions */}
                    <View style={styles.actionsRow}>
                      <TouchableOpacity
                        onPress={() => handleRestore(habit)}
                        style={[styles.restoreButton, { backgroundColor: colors.buttonBackground }]}
                        accessibilityLabel={`Restore ${habit.name}`}>
                        {!settings.isPro && <LockIcon size={12} color={colors.textPrimary} />}
                        <Text style={[styles.restoreText, { color: colors.textPrimary }]}>Restore</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => handleDeletePermanently(habit)}
                        style={styles.deleteButton}
                        accessibilityLabel={`Delete ${habit.name}`}>
                        <TrashIcon size={18} color="#FF5A5F" />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>

        {/* Restore / Delete Hero Modal */}
        {modalHabit && (
          <HeroModal
            visible={Boolean(modalHabit)}
            onClose={() => setModalHabit(null)}
            heroColor={modalHabit.action === 'restore' ? (modalHabit.habit.color || '#4CAF50') : '#EF4444'}
            tagText={modalHabit.action === 'restore' ? 'RESTORE HABIT' : 'DELETE PERMANENTLY'}
            icon={
              modalHabit.action === 'restore' ? (
                <ArchiveIcon size={32} color="#FFFFFF" />
              ) : (
                <TrashIcon size={30} color="#FFFFFF" strokeWidth={2.2} />
              )
            }
            title={modalHabit.action === 'restore' ? `Restore "${modalHabit.habit.name}"?` : `Delete "${modalHabit.habit.name}"?`}
            description={modalHabit.action === 'delete' ? 'This cannot be undone.' : undefined}
            primaryButton={{
              text: modalHabit.action === 'restore' ? 'Restore' : 'Delete',
              isDestructive: modalHabit.action === 'delete',
              onPress: () => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                if (modalHabit.action === 'restore') {
                  restoreHabit(modalHabit.habit.id);
                } else {
                  deleteHabit(modalHabit.habit.id);
                }
                setModalHabit(null);
              },
            }}
            secondaryButton={{
              text: 'Cancel',
              onPress: () => setModalHabit(null),
            }}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  headerSpacer: {
    width: 40,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
  },
  emptyIconBubble: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  cardGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 68,
  },
  rowBorder: {
    borderTopWidth: 1,
  },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
    marginRight: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 13,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  restoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  restoreText: {
    fontSize: 13,
    fontWeight: '600',
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
