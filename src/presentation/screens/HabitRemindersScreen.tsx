import React, { useMemo, useState } from 'react';
import {
  Animated,
  LayoutAnimation,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { HabitReminder } from '../../core/domain/models/habit.model';
import {
  BellIcon,
  ChevronLeftIcon,
  ClockIcon,
  PlusIcon,
  TrashIcon,
} from '../components/common/SvgIcons';
import { TimePickerSheet } from '../components/modals/TimePickerSheet';
import { HeroModal } from '../components/modals/HeroModal';
import { useHabitsViewModel } from '../hooks/useHabitsViewModel';
import { useSettingsViewModel } from '../hooks/useSettingsViewModel';
import { useThemeColors } from '../theme/ThemeContext';
import { getTodayISODate } from '../../core/services/date.utils';
import { hapticsService } from '../../services/haptics';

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
  const colors = useThemeColors();
  const pan = useMemo(() => new Animated.ValueXY(), []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return Math.abs(gestureState.dx) > 15 && Math.abs(gestureState.dy) < 15;
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dx < 0) {
            pan.setValue({ x: Math.max(gestureState.dx, -80), y: 0 });
          } else {
            pan.setValue({ x: 0, y: 0 });
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (gestureState.dx < -40) {
            Animated.spring(pan, {
              toValue: { x: -80, y: 0 },
              useNativeDriver: true,
            }).start();
          } else {
            Animated.spring(pan, {
              toValue: { x: 0, y: 0 },
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    [pan],
  );

  const closeSwipe = () => {
    Animated.spring(pan, {
      toValue: { x: 0, y: 0 },
      useNativeDriver: true,
    }).start();
  };

  const [knobAnim] = useState(new Animated.Value(reminder.enabled ? 23 : 3));

  React.useEffect(() => {
    Animated.timing(knobAnim, {
      toValue: reminder.enabled ? 23 : 3,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [knobAnim, reminder.enabled]);

  return (
    <View style={styles.cardWrapper}>
      {/* Background Delete Action */}
      <View style={styles.deleteBackground}>
        <TouchableOpacity
          onPress={() => {
            closeSwipe();
            onDelete(reminder.id);
          }}
          accessibilityRole="button"
          accessibilityLabel="Delete reminder"
          style={styles.deleteButtonAction}>
          <TrashIcon size={22} color="#FFFFFF" />
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>

      {/* Main Draggable Card */}
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.cardContainer,
          {
            backgroundColor: colors.cardBackground,
            borderColor: colors.borderSubtle,
            borderWidth: 1,
            transform: [{ translateX: pan.x }],
          },
        ]}>
        {/* Row 1: Time, AM/PM, and Toggle Switch */}
        <View style={styles.cardHeaderRow}>
          <TouchableOpacity
            onPress={() => onEditTime(reminder)}
            accessibilityRole="button"
            accessibilityLabel={`Edit time: ${reminder.time} ${reminder.ampm}`}
            style={styles.timeButton}>
            <Text style={[styles.timeText, { color: colors.textPrimary }]}>
              {reminder.time} <Text style={[styles.ampmText, { color: colors.textSecondary }]}>{reminder.ampm}</Text>
            </Text>
          </TouchableOpacity>

          {/* Custom Switch Matching Mockup */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onToggle(reminder.id)}
            accessibilityRole="switch"
            accessibilityState={{ checked: reminder.enabled }}
            accessibilityLabel="Toggle reminder"
            style={styles.switchWrapper}>
            <View
              style={[
                styles.switchTrack,
                { backgroundColor: reminder.enabled ? '#4CAF50' : colors.buttonBackground },
              ]}>
              <Animated.View
                style={[
                  styles.switchKnob,
                  {
                    left: knobAnim,
                    backgroundColor: colors.textPrimary,
                  },
                ]}
              />
            </View>
          </TouchableOpacity>
        </View>

        {/* Row 2: 7 Day Selection Chips */}
        <View style={styles.chipsGrid}>
          {DAY_LETTERS.map((letter, dayIndex) => {
            const isSelected = Boolean(reminder.days[dayIndex]);
            return (
              <TouchableOpacity
                key={`${reminder.id}-day-${dayIndex}`}
                onPress={() => onToggleDay(reminder.id, dayIndex)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isSelected }}
                accessibilityLabel={`${DAY_NAMES[dayIndex]}, ${isSelected ? 'selected' : 'not selected'}`}
                style={styles.chipTouchable}>
                <View
                  style={[
                    styles.chipCircle,
                    isSelected
                      ? { backgroundColor: habitColor }
                      : { backgroundColor: colors.buttonBackground },
                  ]}>
                  <Text
                    style={[
                      styles.chipLabel,
                      isSelected ? { color: '#0E0F12' } : { color: colors.textSecondary },
                    ]}>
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
  const colors = useThemeColors();
  const { habits, updateHabitReminders, toggleToday } = useHabitsViewModel();
  const { settings } = useSettingsViewModel();

  const habit = useMemo(
    () => habits.find((h) => h.id === habitId) || habits[0],
    [habits, habitId],
  );

  const reminders = useMemo(() => habit?.reminders || [], [habit?.reminders]);
  const habitColor = habit?.color || '#4CAF50';

  const [isTimePickerVisible, setIsTimePickerVisible] = useState(false);
  const [editingReminder, setEditingReminder] = useState<HabitReminder | null>(null);

  // HeroModal states
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [limitReachedVisible, setLimitReachedVisible] = useState(false);
  const [infoModal, setInfoModal] = useState<{
    title: string;
    description: string;
    heroColor: string;
  } | null>(null);

  const handleToggleReminder = (id: string) => {
    hapticsService.light();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const nextReminders = reminders.map((r) =>
      r.id === id ? { ...r, enabled: !r.enabled } : r,
    );
    if (habit) {
      updateHabitReminders(habit.id, nextReminders);
    }
  };

  const handleToggleDay = (reminderId: string, dayIndex: number) => {
    hapticsService.light();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const nextReminders = reminders.map((r) => {
      if (r.id === reminderId) {
        const nextDays = [...r.days];
        nextDays[dayIndex] = nextDays[dayIndex] ? 0 : 1;
        return { ...r, days: nextDays };
      }
      return r;
    });
    if (habit) {
      updateHabitReminders(habit.id, nextReminders);
    }
  };

  const handleDeleteReminder = (id: string) => {
    hapticsService.warning();
    setDeleteConfirmId(id);
  };

  const handleExecuteDelete = () => {
    if (!deleteConfirmId) return;
    hapticsService.success();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const nextReminders = reminders.filter((r) => r.id !== deleteConfirmId);
    if (habit) {
      updateHabitReminders(habit.id, nextReminders);
    }
    setDeleteConfirmId(null);
  };

  const handleOpenAdd = () => {
    hapticsService.light();
    if (!settings.isPro && reminders.length >= 1) {
      router.push('/paywall');
      return;
    }
    if (reminders.length >= 3) {
      setLimitReachedVisible(true);
      return;
    }
    setEditingReminder(null);
    setIsTimePickerVisible(true);
  };

  const handleOpenEdit = (reminder: HabitReminder) => {
    hapticsService.light();
    setEditingReminder(reminder);
    setIsTimePickerVisible(true);
  };

  const handleSaveReminder = (time: string, ampm: 'AM' | 'PM', days: number[], seconds?: number) => {
    hapticsService.success();
    if (!editingReminder && !settings.isPro && reminders.length >= 1) {
      router.push('/paywall');
      return;
    }
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    let nextReminders: HabitReminder[];
    if (editingReminder) {
      nextReminders = reminders.map((r) =>
        r.id === editingReminder.id ? { ...r, time, ampm, days, seconds: seconds !== undefined ? seconds : r.seconds } : r
      );
    } else {
      const newReminder: HabitReminder = {
        id: `rem_${Date.now()}`,
        time,
        ampm,
        days,
        enabled: true,
        seconds: seconds || 0,
      };
      nextReminders = [...reminders, newReminder];
    }

    if (habit) {
      updateHabitReminders(habit.id, nextReminders);
    }
    setIsTimePickerVisible(false);
  };

  const todayStr = getTodayISODate();
  const isDoneToday = Boolean(habit?.completedDates?.[todayStr]);

  const handleMarkDone = () => {
    if (habit) {
      hapticsService.success();
      toggleToday(habit.id);
      setInfoModal({
        title: isDoneToday ? 'Marked Not Done' : 'Completed!',
        description: isDoneToday
          ? `Marked "${habit.name}" as not completed for today.`
          : `Great job! "${habit.name}" is marked as done for today.`,
        heroColor: isDoneToday ? '#F59E0B' : '#10B981',
      });
    }
  };

  const handleSnooze = () => {
    hapticsService.light();
    setInfoModal({
      title: 'Reminder Snoozed',
      description: `We'll remind you about "${habit?.name}" in 1 hour.`,
      heroColor: '#3B82F6',
    });
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={[styles.backButton, { backgroundColor: colors.buttonBackground }]}>
            <ChevronLeftIcon size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerTitleGroup}>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>
              {habit?.name || 'Habit'}
            </Text>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Reminders</Text>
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
              { borderColor: colors.borderInactive },
              reminders.length >= 3 && { opacity: 0.4 },
            ]}>
            <PlusIcon size={18} strokeWidth={2.2} color={colors.textPrimary} />
            <Text style={[styles.addReminderText, { color: colors.textPrimary }]}>Add reminder</Text>
          </TouchableOpacity>

          {/* Subtitle / Counter */}
          <Text style={[styles.usageCounterText, { color: colors.textSecondary }]}>
            {reminders.length} of 3 reminders used. Swipe a row left to delete it.
          </Text>

          {/* HOW IT LOOKS Section */}
          <Text style={[styles.howItLooksLabel, { color: colors.textSecondary }]}>HOW IT LOOKS</Text>
          <View style={[styles.previewNotificationCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle, borderWidth: 1 }]}>
            {/* Header with App Tile Icon */}
            <View style={styles.previewHeaderRow}>
              <View style={[styles.appIconTileContainer, { backgroundColor: colors.isDark ? '#F2F3F5' : '#121418' }]}>
                <View style={[styles.tileSquare, { backgroundColor: colors.isDark ? '#0E0F12' : '#E2E5EA' }]} />
                <View style={[styles.tileSquare, { backgroundColor: habitColor }]} />
                <View style={[styles.tileSquare, { backgroundColor: habitColor }]} />
                <View style={[styles.tileSquare, { backgroundColor: colors.isDark ? '#0E0F12' : '#E2E5EA' }]} />
              </View>
              <Text style={[styles.previewAppBrandText, { color: colors.textSecondary }]}>Tilestreak · now</Text>
            </View>

            {/* Notification Title & Body */}
            <Text style={[styles.previewHabitTitle, { color: colors.textPrimary }]}>{habit?.name || 'Read 20 pages'}</Text>
            <Text style={[styles.previewHabitBody, { color: colors.textSecondary }]}>Time for {habit?.name || 'Read 20 pages'}</Text>

            {/* Notification Actions */}
            <View style={styles.previewActionsRow}>
              <TouchableOpacity
                onPress={handleMarkDone}
                accessibilityRole="button"
                accessibilityLabel="Mark done"
                style={[styles.previewActionButton, { backgroundColor: colors.buttonBackground }]}>
                <Text style={[styles.previewActionText, { color: colors.textPrimary }]}>
                  {isDoneToday ? 'Completed ✓' : 'Mark done'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSnooze}
                accessibilityRole="button"
                accessibilityLabel="Snooze 1h"
                style={[styles.previewActionButton, { backgroundColor: colors.buttonBackground }]}>
                <Text style={[styles.previewActionText, { color: colors.textPrimary }]}>Snooze 1h</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        {/* Time Picker Modal */}
        <TimePickerSheet
          visible={isTimePickerVisible}
          initialTime={editingReminder?.time || '7:30'}
          initialAmpm={editingReminder?.ampm || 'AM'}
          initialSeconds={editingReminder?.seconds}
          initialDays={editingReminder?.days || [1, 1, 1, 1, 1, 0, 0]}
          habitColor={habitColor}
          onClose={() => setIsTimePickerVisible(false)}
          onSave={handleSaveReminder}
        />

        {/* Delete Reminder Hero Modal */}
        <HeroModal
          visible={Boolean(deleteConfirmId)}
          onClose={() => setDeleteConfirmId(null)}
          heroColor="#EF4444"
          tagText="DELETE REMINDER"
          icon={<TrashIcon size={32} color="#FFFFFF" strokeWidth={2} />}
          title="Delete Reminder?"
          description="You won't receive notification reminders at this scheduled time."
          primaryButton={{
            text: 'Delete',
            variant: 'danger',
            onPress: handleExecuteDelete,
          }}
          secondaryButton={{
            text: 'Cancel',
            onPress: () => setDeleteConfirmId(null),
          }}
        />

        {/* Limit Reached Hero Modal */}
        <HeroModal
          visible={limitReachedVisible}
          onClose={() => setLimitReachedVisible(false)}
          heroColor="#F59E0B"
          tagText="LIMIT REACHED"
          icon={<BellIcon size={32} color="#FFFFFF" strokeWidth={2} />}
          title="Maximum Reminders"
          description="You can have up to 3 daily reminders per habit."
          primaryButton={{
            text: 'Got It',
            onPress: () => setLimitReachedVisible(false),
          }}
        />

        {/* Action Info Hero Modal */}
        {infoModal && (
          <HeroModal
            visible={Boolean(infoModal)}
            onClose={() => setInfoModal(null)}
            heroColor={infoModal.heroColor}
            tagText="NOTIFICATION"
            icon={<ClockIcon size={32} color="#FFFFFF" strokeWidth={2} />}
            title={infoModal.title}
            description={infoModal.description}
            primaryButton={{
              text: 'OK',
              onPress: () => setInfoModal(null),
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
    lineHeight: 14,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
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
    lineHeight: 44,
  },
  ampmText: {
    fontSize: 15,
    fontWeight: '600',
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
  },
  usageCounterText: {
    marginHorizontal: 4,
    marginTop: 8,
    fontSize: 12,
    fontWeight: '500',
  },
  howItLooksLabel: {
    marginTop: 22,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  previewNotificationCard: {
    marginTop: 8,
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
  },
  previewHabitTitle: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '600',
  },
  previewHabitBody: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 2,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewActionText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
