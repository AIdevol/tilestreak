import React from 'react';
import {
  Alert,
  LayoutAnimation,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Habit } from '../../core/domain/models/habit.model';
import { ChevronLeftIcon, InfoIcon, LockIcon, RenderHabitIcon } from '../components/common/SvgIcons';
import { useHabitsViewModel } from '../hooks/useHabitsViewModel';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatArchivedMeta(habit: Habit): string {
  const completionCount = Object.keys(habit.completedDates || {}).length;
  const countStr = `${completionCount} ${completionCount === 1 ? 'completion' : 'completions'}`;

  if (!habit.archivedAt) {
    return `Archived recently · ${countStr}`;
  }

  const d = new Date(habit.archivedAt);
  if (isNaN(d.getTime())) {
    return `Archived recently · ${countStr}`;
  }

  const day = d.getDate();
  const month = MONTH_NAMES_SHORT[d.getMonth()];
  const year = d.getFullYear();

  return `Archived ${day} ${month} ${year} · ${countStr}`;
}

export function ArchiveScreen() {
  const insets = useSafeAreaInsets();
  const { archivedHabits, restoreHabit, deleteHabit } = useHabitsViewModel();

  const handleRestore = (habit: Habit) => {
    Alert.alert(
      'Restore Habit',
      `Restore "${habit.name}" to your active dashboard?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: () => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            restoreHabit(habit.id);
          },
        },
      ]
    );
  };

  const handleDeletePermanently = (habit: Habit) => {
    Alert.alert(
      'Delete Permanently',
      `Are you sure you want to permanently delete "${habit.name}"? This action cannot be undone and will delete all completion history.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            deleteHabit(habit.id);
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={styles.backButton}>
            <ChevronLeftIcon size={22} color="#F2F3F5" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Archive</Text>
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) },
          ]}
          showsVerticalScrollIndicator={false}>
          {/* Subtitle Paragraph */}
          <Text style={styles.descriptionText}>
            Archived habits are paused and hidden from your dashboard. Their history is kept.
          </Text>

          {/* List of Archived Habits */}
          {archivedHabits.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTitle}>No Archived Habits</Text>
              <Text style={styles.emptySubtitle}>
                When you archive a habit, it will appear here so you can restore or permanently delete it.
              </Text>
            </View>
          ) : (
            <View style={styles.itemsList}>
              {archivedHabits.map((habit) => (
                <View key={habit.id} style={styles.cardContainer}>
                  {/* Habit Info Row: Icon Circle + Title + Meta */}
                  <View style={styles.habitInfoRow}>
                    <View
                      style={[
                        styles.iconCircle,
                        { backgroundColor: habit.tintColor || 'rgba(255, 255, 255, 0.12)' },
                      ]}>
                      <RenderHabitIcon
                        icon={habit.icon}
                        size={22}
                        color={habit.color || '#4CAF50'}
                      />
                    </View>
                    <View style={styles.textContainer}>
                      <Text style={styles.habitNameText} numberOfLines={1}>
                        {habit.name}
                      </Text>
                      <Text style={styles.habitMetaText} numberOfLines={1}>
                        {formatArchivedMeta(habit)}
                      </Text>
                    </View>
                  </View>

                  {/* Buttons Row */}
                  <View style={styles.buttonsRow}>
                    {/* Restore button with PRO badge */}
                    <TouchableOpacity
                      onPress={() => handleRestore(habit)}
                      accessibilityRole="button"
                      accessibilityLabel={`Restore ${habit.name}`}
                      style={styles.restoreButton}>
                      <LockIcon size={16} color="#F2F3F5" />
                      <Text style={styles.restoreButtonText}>Restore</Text>
                      <View style={styles.proBadge}>
                        <Text style={styles.proBadgeText}>PRO</Text>
                      </View>
                    </TouchableOpacity>

                    {/* Delete permanently button */}
                    <TouchableOpacity
                      onPress={() => handleDeletePermanently(habit)}
                      accessibilityRole="button"
                      accessibilityLabel={`Delete permanently ${habit.name}`}
                      style={styles.deleteButton}>
                      <Text style={styles.deleteButtonText}>Delete permanently</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Info Box at Bottom */}
          <View style={styles.infoBox}>
            <View style={styles.infoIconWrapper}>
              <InfoIcon size={20} color="#9A9EA8" strokeWidth={1.8} />
            </View>
            <Text style={styles.infoBoxText}>
              Archived habits do not count towards the 4-habit free limit. Restoring one brings back its grid, streaks and notes.
            </Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0E0F12',
  },
  container: {
    flex: 1,
    backgroundColor: '#0E0F12',
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    marginTop: 8,
    marginBottom: 4,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1A1C21',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headerTitle: {
    marginLeft: 4,
    fontSize: 18,
    fontWeight: '600',
    color: '#F2F3F5',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 8,
  },
  descriptionText: {
    marginHorizontal: 4,
    marginTop: 12,
    marginBottom: 14,
    fontSize: 14,
    lineHeight: 20,
    color: '#9A9EA8',
  },
  itemsList: {
    flexDirection: 'column',
    gap: 10,
  },
  cardContainer: {
    backgroundColor: '#1A1C21',
    borderRadius: 16,
    padding: 16,
  },
  habitInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textContainer: {
    flex: 1,
    minWidth: 0,
  },
  habitNameText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    color: '#F2F3F5',
  },
  habitMetaText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9A9EA8',
    lineHeight: 16,
    marginTop: 2,
  },
  buttonsRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
  },
  restoreButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#2A2D34',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  restoreButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F2F3F5',
  },
  proBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#F2F3F5',
  },
  proBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: '#0E0F12',
  },
  deleteButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF5A5F',
  },
  infoBox: {
    marginTop: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#3A3D46',
    borderStyle: 'dashed',
    padding: 16,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  infoIconWrapper: {
    marginTop: 1,
    flexShrink: 0,
  },
  infoBoxText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: '#9A9EA8',
  },
  emptyContainer: {
    backgroundColor: '#1A1C21',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F2F3F5',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#9A9EA8',
    textAlign: 'center',
    lineHeight: 18,
  },
});
