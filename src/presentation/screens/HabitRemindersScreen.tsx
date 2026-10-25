import React, { useMemo, useState } from 'react';
import {
  Alert,
  Animated,
  LayoutAnimation,
  PanResponder,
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
import { HabitReminder } from '../../core/domain/models/habit.model';
import { ChevronLeftIcon, PlusIcon, TrashIcon } from '../components/common/SvgIcons';
import { TimePickerSheet } from '../components/modals/TimePickerSheet';
import { useHabitsViewModel } from '../hooks/useHabitsViewModel';
import { getTodayISODate } from '../../core/services/date.utils';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

interface HabitRemindersScreenProps {
  habitId?: string;
}

interface ReminderCardProps {
  reminder: HabitReminder;
  habitColor: string;
  onToggle: (id: string) => void;
  onToggleDay: (reminderId: string, dayIndex: number) => void;
  onEditTime: (reminder: HabitReminder) => void;
  onDelete: (id: string) => void;
}

function ReminderCard({
  reminder,
  habitColor,
  onToggle,
  onToggleDay,
  onEditTime,
  onDelete,
}: ReminderCardProps) {
  const pan = useMemo(() => new Animated.ValueXY(), []);
  const [isSwiped, setIsSwiped] = useState(false);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return Math.abs(gestureState.dx) > 15 && Math.abs(gestureState.dy) < 15;
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dx < 0) {
            // Dragging left (reveal delete)
            pan.setValue({ x: Math.max(gestureState.dx, -80), y: 0 });
          } else {
            // Dragging right
            pan.setValue({ x: Math.min(-80 + gestureState.dx, 0), y: 0 });
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dx < -40) {
            // Snap open
            Animated.spring(pan, {
              toValue: { x: -80, y: 0 },
              useNativeDriver: false,
              bounciness: 4,
            }).start(() => setIsSwiped(true));
          } else {
            // Snap closed
            Animated.spring(pan, {
              toValue: { x: 0, y: 0 },
              useNativeDriver: false,
              bounciness: 4,
            }).start(() => setIsSwiped(false));
          }
        },
      }),
    [pan]
  );

  const handleCloseSwipe = () => {
    Animated.spring(pan, {
      toValue: { x: 0, y: 0 },
      useNativeDriver: false,
    }).start(() => setIsSwiped(false));
  };

  return (
    <View style={styles.cardWrapper}>
      {/* Background Delete Action */}
      <View style={styles.deleteBackground}>
        <TouchableOpacity
          onPress={() => onDelete(reminder.id)}
          accessibilityRole="button"
          accessibilityLabel="Delete reminder"
          style={styles.deleteButtonAction}>
          <TrashIcon size={20} color="#F2F3F5" />
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>

      {/* Foreground Card */}
      <Animated.View
        style={[styles.cardContainer, { transform: [{ translateX: pan.x }] }]}
        {...panResponder.panHandlers}>
        {/* Top Row: Time Button + Switch */}
        <View style={styles.cardHeaderRow}>
          <TouchableOpacity
            onPress={() => {
              if (isSwiped) {
                handleCloseSwipe();
              } else {
                onEditTime(reminder);
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={`Change time, ${reminder.time} ${reminder.ampm}`}
            style={styles.timeButton}>
            <Text style={styles.timeText}>
              {reminder.time}
              <Text style={styles.ampmText}> {reminder.ampm}</Text>
            </Text>
          </TouchableOpacity>

          <View style={styles.switchWrapper}>
            <TouchableOpacity
              onPress={() => onToggle(reminder.id)}
              accessibilityRole="switch"
              accessibilityState={{ checked: reminder.enabled }}
              accessibilityLabel={`Reminder at ${reminder.time} ${reminder.ampm}`}
              style={[
                styles.switchTrack,
                { backgroundColor: reminder.enabled ? habitColor : '#3A3D46' },
              ]}>
              <View
                style={[
                  styles.switchKnob,
                  {
                    left: reminder.enabled ? 23 : 3,
                    backgroundColor: reminder.enabled ? '#F2F3F5' : '#9A9EA8',
                  },
                ]}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Bottom Row: 7 Day Chips */}
        <View style={styles.chipsGrid}>
          {DAY_LETTERS.map((letter, idx) => {
            const on = reminder.days[idx] === 1;
            return (
              <TouchableOpacity
                key={`chip-${reminder.id}-${idx}`}
                onPress={() => onToggleDay(reminder.id, idx)}
                accessibilityRole="button"
                accessibilityLabel={DAY_NAMES[idx]}
                accessibilityState={{ selected: on }}
                style={styles.chipTouchable}>
                <View
                  style={[
                    styles.chipCircle,
                    on
                      ? { backgroundColor: habitColor }
                      : { backgroundColor: 'rgba(255, 255, 255, 0.08)' },
                  ]}>
                  <Text style={[styles.chipLabel, { color: on ? '#0E0F12' : '#C4C7CF' }]}>
                    {letter}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </Animated.View>
    </View>
  );
}

export function HabitRemindersScreen({ habitId }: HabitRemindersScreenProps) {
  const insets = useSafeAreaInsets();
  const { habits, updateHabitReminders, toggleToday } = useHabitsViewModel();

  const habit = useMemo(() => {
    return habits.find((h) => h.id === habitId) || habits[0];
  }, [habits, habitId]);

  const habitColor = habit?.color || '#4CAF50';
  const reminders = habit?.reminders || [];

  // Time picker modal state
  const [isTimePickerVisible, setIsTimePickerVisible] = useState(false);
  const [editingReminder, setEditingReminder] = useState<HabitReminder | null>(null);

  const handleToggleReminder = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const nextReminders = reminders.map((r) =>
      r.id === id ? { ...r, enabled: !r.enabled } : r
    );
    if (habit) {
      updateHabitReminders(habit.id, nextReminders);
    }
  };

  const handleToggleDay = (reminderId: string, dayIndex: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const nextReminders = reminders.map((r) => {
      if (r.id !== reminderId) return r;
      const nextDays = [...r.days];
      nextDays[dayIndex] = nextDays[dayIndex] === 1 ? 0 : 1;
      return { ...r, days: nextDays };
    });
    if (habit) {
      updateHabitReminders(habit.id, nextReminders);
    }
  };

  const handleDeleteReminder = (id: string) => {
    Alert.alert('Delete Reminder', 'Are you sure you want to delete this reminder?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          const nextReminders = reminders.filter((r) => r.id !== id);
          if (habit) {
            updateHabitReminders(habit.id, nextReminders);
          }
        },
      },
    ]);
  };

  const handleOpenAdd = () => {
    if (reminders.length >= 3) {
      Alert.alert('Limit Reached', 'You can have a maximum of 3 reminders per habit.');
      return;
    }
    setEditingReminder(null);
    setIsTimePickerVisible(true);
  };

  const handleOpenEdit = (reminder: HabitReminder) => {
    setEditingReminder(reminder);
    setIsTimePickerVisible(true);
  };

  const handleSaveReminder = (time: string, ampm: 'AM' | 'PM', days: number[]) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    let nextReminders: HabitReminder[];
    if (editingReminder) {
      nextReminders = reminders.map((r) =>
        r.id === editingReminder.id ? { ...r, time, ampm, days } : r
      );
    } else {
      const newReminder: HabitReminder = {
        id: `rem_${Date.now()}`,
        time,
        ampm,
        days,
        enabled: true,
      };
      nextReminders = [...reminders, newReminder];
    }

    if (habit) {
      updateHabitReminders(habit.id, nextReminders);
    }
  };

  const todayStr = getTodayISODate();
  const isDoneToday = Boolean(habit?.completedDates[todayStr]);

  const handleMarkDone = () => {
    if (habit) {
      toggleToday(habit.id);
      Alert.alert(
        isDoneToday ? 'Marked Not Done' : 'Completed!',
        isDoneToday
          ? `Marked "${habit.name}" as not completed for today.`
          : `Great job! "${habit.name}" is marked as done for today.`,
        [{ text: 'OK' }]
      );
    }
  };

  const handleSnooze = () => {
    Alert.alert('Reminder Snoozed', `We'll remind you about "${habit?.name}" in 1 hour.`, [
      { text: 'OK' },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={styles.backButton}>
            <ChevronLeftIcon size={22} color="#F2F3F5" />
          </TouchableOpacity>
          <View style={styles.headerTitleGroup}>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {habit?.name || 'Habit'}
            </Text>
            <Text style={styles.headerTitle}>Reminders</Text>
          </View>
        </View>

        {/* Content */}
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) },
          ]}
          showsVerticalScrollIndicator={false}>
          {/* Reminders List */}
          <View style={styles.remindersList}>
            {reminders.map((r) => (
              <ReminderCard
                key={r.id}
                reminder={r}
                habitColor={habitColor}
                onToggle={handleToggleReminder}
                onToggleDay={handleToggleDay}
                onEditTime={handleOpenEdit}
                onDelete={handleDeleteReminder}
              />
            ))}
          </View>

          {/* Add reminder button */}
          <TouchableOpacity
            onPress={handleOpenAdd}
            disabled={reminders.length >= 3}
            accessibilityRole="button"
            accessibilityLabel="Add reminder"
            style={[
              styles.addReminderButton,
              reminders.length >= 3 && { opacity: 0.4 },
            ]}>
            <PlusIcon size={18} strokeWidth={2.2} color="#F2F3F5" />
            <Text style={styles.addReminderText}>Add reminder</Text>
          </TouchableOpacity>

          {/* Subtitle / Counter */}
          <Text style={styles.usageCounterText}>
            {reminders.length} of 3 reminders used. Swipe a row left to delete it.
          </Text>

          {/* HOW IT LOOKS Section */}
          <Text style={styles.howItLooksLabel}>HOW IT LOOKS</Text>
          <View style={styles.previewNotificationCard}>
            {/* Header with App Tile Icon */}
            <View style={styles.previewHeaderRow}>
              <View style={styles.appIconTileContainer}>
                <View style={[styles.tileSquare, { backgroundColor: '#0E0F12' }]} />
                <View style={[styles.tileSquare, { backgroundColor: habitColor }]} />
                <View style={[styles.tileSquare, { backgroundColor: habitColor }]} />
                <View style={[styles.tileSquare, { backgroundColor: '#0E0F12' }]} />
              </View>
              <Text style={styles.previewAppBrandText}>Tilestreak · now</Text>
            </View>

            {/* Notification Title & Body */}
            <Text style={styles.previewHabitTitle}>{habit?.name || 'Read 20 pages'}</Text>
            <Text style={styles.previewHabitBody}>Time for {habit?.name || 'Read 20 pages'}</Text>

            {/* Notification Actions */}
            <View style={styles.previewActionsRow}>
              <TouchableOpacity
                onPress={handleMarkDone}
                accessibilityRole="button"
                accessibilityLabel="Mark done"
                style={styles.previewActionButton}>
                <Text style={styles.previewActionText}>
                  {isDoneToday ? 'Completed ✓' : 'Mark done'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSnooze}
                accessibilityRole="button"
                accessibilityLabel="Snooze 1h"
                style={styles.previewActionButton}>
                <Text style={styles.previewActionText}>Snooze 1h</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        {/* Time Picker Modal */}
        <TimePickerSheet
          visible={isTimePickerVisible}
          initialTime={editingReminder?.time || '7:30'}
          initialAmPm={editingReminder?.ampm || 'AM'}
          initialDays={editingReminder?.days || [1, 1, 1, 1, 1, 0, 0]}
          habitColor={habitColor}
          onClose={() => setIsTimePickerVisible(false)}
          onSave={handleSaveReminder}
        />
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
    marginBottom: 8,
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
  headerTitleGroup: {
    marginLeft: 4,
    justifyContent: 'center',
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9A9EA8',
    lineHeight: 14,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F2F3F5',
    lineHeight: 22,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 8,
  },
  remindersList: {
    flexDirection: 'column',
    gap: 10,
  },
  cardWrapper: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
  },
  deleteBackground: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#FF5A5F',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingRight: 16,
  },
  deleteButtonAction: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    height: '100%',
  },
  deleteButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#F2F3F5',
    marginTop: 4,
  },
  cardContainer: {
    backgroundColor: '#1A1C21',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeButton: {
    height: 44,
    justifyContent: 'center',
  },
  timeText: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.5,
    color: '#F2F3F5',
    lineHeight: 44,
  },
  ampmText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#9A9EA8',
  },
  switchWrapper: {
    justifyContent: 'center',
  },
  switchTrack: {
    position: 'relative',
    width: 52,
    height: 32,
    borderRadius: 16,
    padding: 0,
    justifyContent: 'center',
  },
  switchKnob: {
    position: 'absolute',
    top: 3,
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  chipsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  chipTouchable: {
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  addReminderButton: {
    marginTop: 12,
    width: '100%',
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#626672',
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addReminderText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F2F3F5',
  },
  usageCounterText: {
    marginHorizontal: 4,
    marginTop: 8,
    fontSize: 12,
    fontWeight: '500',
    color: '#9A9EA8',
  },
  howItLooksLabel: {
    marginTop: 22,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    color: '#9A9EA8',
  },
  previewNotificationCard: {
    marginTop: 8,
    backgroundColor: '#1A1C21',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  previewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appIconTileContainer: {
    width: 20,
    height: 20,
    borderRadius: 5,
    backgroundColor: '#F2F3F5',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    padding: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tileSquare: {
    width: 5,
    height: 5,
    borderRadius: 1,
  },
  previewAppBrandText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9A9EA8',
  },
  previewHabitTitle: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '600',
    color: '#F2F3F5',
  },
  previewHabitBody: {
    fontSize: 14,
    color: '#C4C7CF',
    lineHeight: 20,
  },
  previewActionsRow: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 8,
  },
  previewActionButton: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#2A2D34',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F2F3F5',
  },
});
