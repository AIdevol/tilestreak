import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  formatDisplayHeaderDate,
  getTodayISODate,
  parseISODate,
} from '../../core/services/date.utils';
import {
  CalendarDayCell,
  HabitAnalyticsService,
} from '../../core/services/habit-analytics.service';
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  NoteIcon,
} from '../components/common/SvgIcons';
import { DayNoteSheet } from '../components/modals/DayNoteSheet';
import { useHabitsViewModel } from '../hooks/useHabitsViewModel';
import { useThemeColors } from '../theme/ThemeContext';

interface HabitCalendarScreenProps {
  habitId: string;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function HabitCalendarScreen({ habitId }: HabitCalendarScreenProps) {
  const colors = useThemeColors();
  const { habits, toggleDate, saveHabitNote } = useHabitsViewModel();

  const habit = useMemo(
    () => habits.find((h) => h.id === habitId) ?? null,
    [habits, habitId]
  );

  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => getTodayISODate(), []);

  // Calendar Month & Year State
  const [currentYear, setCurrentYear] = useState<number>(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(today.getMonth());

  // Selected Day State (defaults to today or latest note day)
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
    return todayStr;
  });

  // Note Sheet State
  const [isNoteModalVisible, setIsNoteModalVisible] = useState<boolean>(false);

  // Month navigation handlers
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentYear((y) => y - 1);
      setCurrentMonth(11);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentYear((y) => y + 1);
      setCurrentMonth(0);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const isNextDisabled = useMemo(() => {
    // Disable if month is beyond today's month + 1 year limit
    const futureLimit = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    const displayedDate = new Date(currentYear, currentMonth, 1);
    return displayedDate >= futureLimit;
  }, [currentYear, currentMonth, today]);

  // Compute month calendar data
  const calendarData = useMemo(() => {
    if (!habit) return null;
    return HabitAnalyticsService.getMonthCalendarData(
      habit,
      currentYear,
      currentMonth,
      today
    );
  }, [habit, currentYear, currentMonth, today]);

  // Selected day details
  const selectedDayInfo = useMemo(() => {
    if (!selectedDateStr || !habit) return null;
    const dateObj = parseISODate(selectedDateStr);
    const formattedTitle = formatDisplayHeaderDate(dateObj);
    const isDone = Boolean(habit.completedDates[selectedDateStr]);
    const isToday = selectedDateStr === todayStr;
    const isFuture = dateObj.getTime() > today.getTime() && !isToday;
    const note = habit.notes ? habit.notes[selectedDateStr] : undefined;
    const hasNote = Boolean(note && note.trim().length > 0);

    let statusLabel = 'Missed';
    let statusBg = 'rgba(255,255,255,0.08)';
    let statusColor = '#9A9EA8';

    if (isFuture) {
      statusLabel = 'Upcoming';
      statusBg = 'rgba(255,255,255,0.05)';
      statusColor = '#7A7E89';
    } else if (isDone) {
      statusLabel = 'Done';
      statusBg = 'rgba(76,175,80,0.16)';
      statusColor = '#7BD07F';
    }

    return {
      dateStr: selectedDateStr,
      formattedTitle,
      isDone,
      isToday,
      isFuture,
      statusLabel,
      statusBg,
      statusColor,
      hasNote,
      note,
    };
  }, [selectedDateStr, habit, today, todayStr]);

  // Handle day tap
  const handleSelectDay = (cell: CalendarDayCell) => {
    if (cell.isBlank) return;
    setSelectedDateStr(cell.dateStr);
  };

  // Toggle done for selected day
  const handleToggleSelectedDay = () => {
    if (!habit || !selectedDateStr) return;
    toggleDate(habit.id, selectedDateStr);
  };

  // Open note sheet
  const handleOpenNoteModal = () => {
    setIsNoteModalVisible(true);
  };

  // Save note
  const handleSaveNote = async (text: string, shouldMarkDone?: boolean) => {
    if (!habit || !selectedDateStr) return;
    await saveHabitNote(habit.id, selectedDateStr, text);
    if (shouldMarkDone && !habit.completedDates[selectedDateStr]) {
      toggleDate(habit.id, selectedDateStr);
    }
    setIsNoteModalVisible(false);
  };

  // Delete note
  const handleDeleteNote = async () => {
    if (!habit || !selectedDateStr) return;
    await saveHabitNote(habit.id, selectedDateStr, '');
    setIsNoteModalVisible(false);
  };

  if (!habit || !calendarData) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            accessibilityLabel="Back">
            <ChevronLeftIcon size={22} color="#F2F3F5" />
          </TouchableOpacity>
          <Text style={styles.notFoundText}>Habit not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const habitColor = habit.color || '#4CAF50';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <ScrollView
        style={[styles.scrollContainer, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Top Header Bar */}
        <View style={styles.header}>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: colors.buttonBackground }]}
            onPress={() => router.back()}
            activeOpacity={0.7}
            accessibilityLabel="Back">
            <ChevronLeftIcon size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerTitleGroup}>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>Calendar</Text>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {habit.name}
            </Text>
          </View>
        </View>

        {/* Month Calendar Card */}
        <View style={[styles.calendarCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle, borderWidth: 1 }]}>
          {/* Month Selector Row */}
          <View style={styles.monthHeader}>
            <TouchableOpacity
              style={[styles.monthNavButton, { backgroundColor: colors.buttonBackground }]}
              onPress={handlePrevMonth}
              activeOpacity={0.7}
              accessibilityLabel="Previous month">
              <ChevronLeftIcon size={20} color={colors.textPrimary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.monthTitleButton}
              activeOpacity={0.7}
              onPress={() => {
                // Quick reset to current month
                setCurrentYear(today.getFullYear());
                setCurrentMonth(today.getMonth());
              }}>
              <Text style={[styles.monthTitleText, { color: colors.textPrimary }]}>
                {calendarData.monthName} {calendarData.year}
              </Text>
              <ChevronDownIcon size={14} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.monthNavButton,
                { backgroundColor: colors.buttonBackground },
                isNextDisabled && styles.monthNavButtonDisabled,
              ]}
              onPress={handleNextMonth}
              disabled={isNextDisabled}
              activeOpacity={0.7}
              accessibilityLabel="Next month">
              <ChevronRightIcon
                size={20}
                color={isNextDisabled ? colors.textMuted : colors.textPrimary}
              />
            </TouchableOpacity>
          </View>

          {/* Weekday Row (Mon - Sun) */}
          <View style={styles.weekdayRow}>
            {WEEKDAYS.map((day) => (
              <View key={day} style={styles.weekdayCol}>
                <Text style={[styles.weekdayText, { color: colors.textSecondary }]}>{day}</Text>
              </View>
            ))}
          </View>

          {/* 7-Column Day Grid */}
          <View style={styles.dayGrid}>
            {calendarData.cells.map((cell, idx) => {
              if (cell.isBlank) {
                return (
                  <View key={`blank-${idx}`} style={styles.dayCellContainer}>
                    <View style={styles.dayCellPlaceholder} />
                  </View>
                );
              }

              const isSelected = cell.dateStr === selectedDateStr;

              // Cell styles
              let cellBg = 'transparent';
              let cellFg = colors.textPrimary;
              let cellBorderColor = colors.borderInactive;
              let cellBorderWidth = 1.5;

              if (cell.isDone) {
                cellBg = habitColor;
                cellFg = '#0E0F12';
                cellBorderWidth = 0;
              } else if (cell.isFuture) {
                cellFg = colors.textMuted;
                cellBorderColor = 'transparent';
              }

              // Selected day ring styling
              const selectedBorderWidth = isSelected ? 2.5 : cellBorderWidth;
              const selectedBorderColor = isSelected
                ? colors.textPrimary
                : cellBorderColor;

              // Note dot color
              const dotColor = cell.isDone ? '#0E0F12' : colors.textPrimary;

              return (
                <View
                  key={`day-${cell.dateStr}-${idx}`}
                  style={styles.dayCellContainer}>
                  <TouchableOpacity
                    style={[
                      styles.dayButton,
                      {
                        backgroundColor: cellBg,
                        borderWidth: selectedBorderWidth,
                        borderColor: selectedBorderColor,
                      },
                      cell.isToday &&
                        !isSelected && {
                          borderWidth: 2,
                          borderColor: '#F2F3F5',
                        },
                    ]}
                    onPress={() => handleSelectDay(cell)}
                    activeOpacity={0.7}
                    accessibilityLabel={cell.ariaLabel}>
                    <Text
                      style={[
                        styles.dayNumberText,
                        { color: cellFg },
                        cell.isDone && styles.dayNumberDone,
                      ]}>
                      {cell.dayNumber}
                    </Text>

                    {cell.hasNote && (
                      <View
                        style={[
                          styles.noteDot,
                          { backgroundColor: dotColor },
                        ]}
                      />
                    )}
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </View>

        {/* Legend Row */}
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View
              style={[styles.legendCircleDone, { backgroundColor: habitColor }]}
            />
            <Text style={styles.legendLabel}>Done</Text>
          </View>

          <View style={styles.legendItem}>
            <View style={styles.legendCircleMissed} />
            <Text style={styles.legendLabel}>Missed</Text>
          </View>

          <View style={styles.legendItem}>
            <View style={styles.legendDotNote} />
            <Text style={styles.legendLabel}>Has note</Text>
          </View>
        </View>

        {/* Monthly Progress Card */}
        <View style={[styles.progressCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle, borderWidth: 1 }]}>
          <View style={styles.progressHeader}>
            <Text style={[styles.progressTitle, { color: colors.textPrimary }]}>
              {calendarData.progressLabel}
            </Text>
            <Text style={[styles.progressPercentage, { color: habitColor }]}>
              {calendarData.percentage}%
            </Text>
          </View>
          <View style={[styles.progressBarTrack, { backgroundColor: colors.buttonBackground }]}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${Math.min(100, Math.max(0, calendarData.percentage))}%`,
                  backgroundColor: habitColor,
                },
              ]}
            />
          </View>
        </View>

        {/* Selected Day Editor Card */}
        {selectedDayInfo && (
          <View style={[styles.editorCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle, borderWidth: 1 }]}>
            <View style={styles.editorHeader}>
              <View>
                <Text style={[styles.editorSubtitle, { color: colors.textSecondary }]}>Selected day</Text>
                <Text style={[styles.editorTitle, { color: colors.textPrimary }]}>
                  {selectedDayInfo.formattedTitle}
                </Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: selectedDayInfo.statusBg },
                ]}>
                <Text
                  style={[
                    styles.statusBadgeText,
                    { color: selectedDayInfo.statusColor },
                  ]}>
                  {selectedDayInfo.statusLabel}
                </Text>
              </View>
            </View>

            {/* Action Buttons: Edit note & Mark done/not done */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: colors.buttonBackground }]}
                onPress={handleOpenNoteModal}
                activeOpacity={0.7}
                accessibilityLabel={
                  selectedDayInfo.hasNote ? 'Edit note' : 'Add note'
                }>
                <Text style={[styles.actionButtonText, { color: colors.textPrimary }]}>
                  {selectedDayInfo.hasNote ? 'Edit note' : 'Add note'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: colors.buttonBackground }]}
                onPress={handleToggleSelectedDay}
                activeOpacity={0.7}
                accessibilityLabel={
                  selectedDayInfo.isDone ? 'Mark not done' : 'Mark done'
                }>
                <Text style={[styles.actionButtonText, { color: colors.textPrimary }]}>
                  {selectedDayInfo.isDone ? 'Mark not done' : 'Mark done'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Note Preview Box (if note exists) */}
            {selectedDayInfo.hasNote && selectedDayInfo.note && (
              <TouchableOpacity
                style={[styles.notePreviewBox, { backgroundColor: colors.buttonBackground }]}
                onPress={handleOpenNoteModal}
                activeOpacity={0.8}>
                <View style={styles.notePreviewHeader}>
                  <NoteIcon size={14} color={colors.textSecondary} />
                  <Text style={[styles.notePreviewLabel, { color: colors.textSecondary }]}>Day Note</Text>
                </View>
                <Text style={[styles.notePreviewText, { color: colors.textPrimary }]} numberOfLines={3}>
                  {selectedDayInfo.note}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      {/* Day Note Bottom Sheet */}
      <DayNoteSheet
        visible={isNoteModalVisible}
        dateStr={selectedDateStr}
        formattedDate={selectedDayInfo?.formattedTitle || ''}
        initialNote={selectedDayInfo?.note || ''}
        habitColor={habitColor}
        isDone={selectedDayInfo?.isDone || false}
        onClose={() => setIsNoteModalVisible(false)}
        onSave={handleSaveNote}
        onDelete={handleDeleteNote}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0E0F12',
  },
  scrollContainer: {
    flex: 1,
    backgroundColor: '#0E0F12',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1A1C21',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleGroup: {
    marginLeft: 12,
    justifyContent: 'center',
    flex: 1,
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
  notFoundText: {
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '600',
    color: '#F2F3F5',
  },

  /* Calendar Card */
  calendarCard: {
    marginTop: 16,
    backgroundColor: '#1A1C21',
    borderRadius: 16,
    padding: 12,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
  },
  monthNavButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2A2D34',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthNavButtonDisabled: {
    opacity: 0.6,
  },
  monthTitleButton: {
    height: 44,
    paddingHorizontal: 12,
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  monthTitleText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#F2F3F5',
  },
  weekdayRow: {
    flexDirection: 'row',
    marginVertical: 6,
  },
  weekdayCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9A9EA8',
    textAlign: 'center',
  },
  dayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 6,
  },
  dayCellContainer: {
    width: '14.285%', // 100% / 7 columns
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellPlaceholder: {
    width: 44,
    height: 44,
  },
  dayButton: {
    position: 'relative',
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumberText: {
    fontSize: 15,
    fontWeight: '600',
  },
  dayNumberDone: {
    color: '#0E0F12',
  },
  noteDot: {
    position: 'absolute',
    bottom: 5,
    width: 4,
    height: 4,
    borderRadius: 2,
  },

  /* Legend */
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 14,
    marginHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendCircleDone: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendCircleMissed: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#626672',
  },
  legendDotNote: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#F2F3F5',
  },
  legendLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#C4C7CF',
  },

  /* Progress Card */
  progressCard: {
    marginTop: 14,
    backgroundColor: '#1A1C21',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  progressTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F2F3F5',
  },
  progressPercentage: {
    fontSize: 13,
    fontWeight: '600',
  },
  progressBarTrack: {
    marginTop: 10,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },

  /* Selected Day Editor Card */
  editorCard: {
    marginTop: 12,
    backgroundColor: '#1A1C21',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  editorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  editorSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9A9EA8',
  },
  editorTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F2F3F5',
    lineHeight: 22,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#2A2D34',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    color: '#F2F3F5',
    fontSize: 14,
    fontWeight: '600',
  },

  /* Note Preview Box */
  notePreviewBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  notePreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  notePreviewLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9A9EA8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  notePreviewText: {
    fontSize: 13,
    lineHeight: 18,
    color: '#C4C7CF',
  },
});

