import { router } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Habit } from '../../core/domain/models/habit.model';
import {
  GridCell,
  HabitAnalyticsService,
  WeekDayItem,
} from '../../core/services/habit-analytics.service';
import { UpdateHabitDTO } from '../../core/use-cases/update-habit.use-case';
import {
  BellIcon,
  CalendarIcon,
  CheckmarkIcon,
  ChevronLeftIcon,
  NoteIcon,
  PencilIcon,
  RenderHabitIcon,
} from '../components/common/SvgIcons';
import { AddHabitModal } from '../components/modals/AddHabitModal';
import { ThemeColors } from '../theme/colors';

interface HabitDetailScreenProps {
  habit: Habit;
  onToggleToday: (habitId: string) => void;
  onToggleDate: (habitId: string, dateStr: string) => void;
  onUpdateHabit: (dto: UpdateHabitDTO) => void;
}

export function HabitDetailScreen({
  habit,
  onToggleToday,
  onToggleDate,
  onUpdateHabit,
}: HabitDetailScreenProps) {
  const insets = useSafeAreaInsets();
  const pastYearScrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Compute analytics
  const stats = useMemo(() => HabitAnalyticsService.calculateDetailedStats(habit), [habit]);
  const pastYearWeeks = useMemo(() => HabitAnalyticsService.getPastYearGrid(habit), [habit]);
  const thisWeekDays = useMemo(() => HabitAnalyticsService.getThisWeekDays(habit), [habit]);
  const weekdayBars = useMemo(() => HabitAnalyticsService.getWeekdayStats(habit), [habit]);
  const monthStats = useMemo(() => HabitAnalyticsService.getLast12MonthsStats(habit), [habit]);
  const noteCount = useMemo(
    () => Object.keys(habit.notes || {}).filter((k) => Boolean(habit.notes?.[k]?.trim())).length,
    [habit.notes]
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleReminderPress = () => {
    if (habit.reminderTime) {
      Alert.alert(
        'Habit Reminder',
        `Daily reminder is currently set for ${habit.reminderTime}.\nYou can change it by editing this habit.`,
        [{ text: 'OK' }],
      );
    } else {
      Alert.alert(
        'Habit Reminder',
        'No reminders set for this habit. Tap Edit to schedule a daily reminder.',
        [{ text: 'OK' }],
      );
    }
  };

  const handleOpenCalendar = () => {
    router.push({
      pathname: '/habit/[id]/calendar',
      params: { id: habit.id },
    });
  };

  const handleOpenNotes = () => {
    router.push({
      pathname: '/habit/[id]/calendar',
      params: { id: habit.id },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        {/* Top Header (44px) */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={styles.headerCircleButton}>
            <ChevronLeftIcon size={22} color={ThemeColors.textPrimary} />
          </TouchableOpacity>

          <Text style={styles.headerTitle} numberOfLines={1}>
            {habit.name}
          </Text>

          <TouchableOpacity
            onPress={handleReminderPress}
            accessibilityRole="button"
            accessibilityLabel="Reminders"
            style={styles.headerCircleButton}>
            <BellIcon size={20} color={ThemeColors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setIsEditModalOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Edit habit"
            style={styles.headerCircleButton}>
            <PencilIcon size={20} color={ThemeColors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Scrollable Content */}
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) },
          ]}
          showsVerticalScrollIndicator={false}>
          {/* Habit Meta Row: Icon + Description + Subtitle */}
          <View style={styles.metaRow}>
            <View style={[styles.metaIconBadge, { backgroundColor: habit.tintColor }]}>
              <RenderHabitIcon icon={habit.icon} size={24} color={habit.color} />
            </View>
            <View style={styles.metaTextContainer}>
              <Text style={styles.metaDescription}>
                {habit.description?.trim() || 'Daily habit'}
              </Text>
              <Text style={styles.metaSubtitle}>{stats.subtitle}</Text>
            </View>
          </View>

          {/* Primary Action Button: "Done today" / "Mark as done" */}
          <TouchableOpacity
            onPress={() => onToggleToday(habit.id)}
            accessibilityRole="button"
            accessibilityLabel={stats.isCompletedToday ? 'Done today' : 'Mark as done'}
            style={[
              styles.primaryCta,
              stats.isCompletedToday
                ? { backgroundColor: habit.color }
                : {
                    backgroundColor: habit.tintColor,
                    borderColor: habit.color,
                    borderWidth: 1.5,
                  },
            ]}>
            <CheckmarkIcon
              size={20}
              color={stats.isCompletedToday ? '#0E0F12' : habit.color}
              strokeWidth={2.6}
            />
            <Text
              style={[
                styles.primaryCtaText,
                stats.isCompletedToday ? { color: '#0E0F12' } : { color: habit.color },
              ]}>
              {stats.isCompletedToday ? 'Done today' : 'Mark as done'}
            </Text>
          </TouchableOpacity>

          {/* Stat Cards: 4 columns (Streak, Best, Rate, Total) */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.currentStreak}</Text>
              <Text style={styles.statLabel}>Streak</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.bestStreak}</Text>
              <Text style={styles.statLabel}>Best</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.completionRate}</Text>
              <Text style={styles.statLabel}>Rate</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.totalCompletions}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
          </View>

          {/* Past Year Contribution Grid Card */}
          <View style={styles.pastYearCard}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Past year</Text>
              <Text style={styles.cardSubtitle}>Scroll for earlier</Text>
            </View>

            <View style={styles.pastYearGridWrapper}>
              <ScrollView
                ref={pastYearScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.pastYearScrollContent}
                onContentSizeChange={() => {
                  pastYearScrollRef.current?.scrollToEnd({ animated: false });
                }}>
                <View style={styles.pastYearColumnsRow}>
                  {pastYearWeeks.map((week, wIdx) => (
                    <View key={`week-${wIdx}`} style={styles.pastYearColumn}>
                      {week.map((cell: GridCell, dIdx: number) => {
                        const cellBg = cell.isFuture
                          ? 'transparent'
                          : cell.isCompleted
                            ? habit.color
                            : 'rgba(255, 255, 255, 0.07)';

                        return (
                          <Pressable
                            key={cell.dateStr}
                            disabled={cell.isFuture}
                            onPress={() => onToggleDate(habit.id, cell.dateStr)}
                            accessibilityLabel={`${cell.dateStr}, ${cell.isCompleted ? 'completed' : 'not completed'}`}
                            style={[
                              styles.gridCell,
                              { backgroundColor: cellBg },
                              cell.isToday && styles.todayRing,
                            ]}
                          />
                        );
                      })}
                    </View>
                  ))}
                </View>
              </ScrollView>

              {/* Left Subtle Gradient Mask */}
              <View pointerEvents="none" style={styles.leftFadeOverlay} />
            </View>
          </View>

          {/* This Week Card (Day Circles) */}
          <View style={styles.thisWeekCard}>
            <Text style={styles.cardTitle}>This week</Text>
            <View style={styles.thisWeekRow}>
              {thisWeekDays.map((d: WeekDayItem) => {
                const dayBg = d.isFuture
                  ? 'rgba(255, 255, 255, 0.04)'
                  : d.isCompleted
                    ? habit.color
                    : 'rgba(255, 255, 255, 0.07)';

                return (
                  <View key={d.dateStr} style={styles.dayCol}>
                    <Text style={styles.dayColLabel}>{d.label}</Text>
                    <TouchableOpacity
                      disabled={d.isFuture}
                      onPress={() => onToggleDate(habit.id, d.dateStr)}
                      accessibilityRole="button"
                      accessibilityLabel={`${d.fullName}, ${d.isCompleted ? 'done' : d.isFuture ? 'upcoming' : 'not done'}`}
                      style={[
                        styles.dayCircle,
                        { backgroundColor: dayBg },
                        d.isToday && styles.todayDayCircleRing,
                      ]}>
                      {d.isCompleted ? (
                        <CheckmarkIcon size={18} color="#0E0F12" strokeWidth={2.6} />
                      ) : null}
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Charts Row: By Weekday & Last 12 Months */}
          <View style={styles.chartsRow}>
            {/* By Weekday Bar Chart */}
            <View style={styles.chartCard}>
              <Text style={styles.cardTitle}>By weekday</Text>
              <View style={styles.barsContainer}>
                {weekdayBars.map((b, idx) => (
                  <View
                    key={`wd-${idx}`}
                    style={[
                      styles.weekdayBar,
                      {
                        height: b.height,
                        backgroundColor: b.isPeak ? habit.color : habit.tintColor,
                      },
                    ]}
                  />
                ))}
              </View>
              <View style={styles.chartLabelsRow}>
                {weekdayBars.map((b, idx) => (
                  <Text key={`wd-lbl-${idx}`} style={styles.chartBottomLabel}>
                    {b.dayLabel}
                  </Text>
                ))}
              </View>
            </View>

            {/* Last 12 Months Bar Chart */}
            <View style={styles.chartCard}>
              <Text style={styles.cardTitle}>Last 12 months</Text>
              <View style={styles.barsContainer}>
                {monthStats.bars.map((m, idx) => (
                  <View
                    key={`m-${idx}`}
                    style={[
                      styles.monthBar,
                      {
                        height: m.height,
                        backgroundColor: m.isPeak ? habit.color : habit.tintColor,
                      },
                    ]}
                  />
                ))}
              </View>
              <View style={styles.monthLabelsRow}>
                <Text style={styles.chartBottomLabel}>{monthStats.firstMonthLabel}</Text>
                <Text style={styles.chartBottomLabel}>{monthStats.lastMonthLabel}</Text>
              </View>
            </View>
          </View>

          {/* Bottom Action Buttons: Open calendar & Notes */}
          <View style={styles.bottomButtonsRow}>
            <TouchableOpacity
              onPress={handleOpenCalendar}
              accessibilityRole="button"
              accessibilityLabel="Open calendar"
              style={styles.actionButton}>
              <CalendarIcon size={20} color={ThemeColors.textPrimary} />
              <Text style={styles.actionButtonText}>Open calendar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleOpenNotes}
              accessibilityRole="button"
              accessibilityLabel={`Notes, ${noteCount} entries`}
              style={styles.actionButton}>
              <NoteIcon size={20} color={ThemeColors.textPrimary} />
              <Text style={styles.actionButtonText}>
                {noteCount > 0 ? `Notes (${noteCount})` : 'Notes'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Edit Habit Modal */}
        {isEditModalOpen && (
          <AddHabitModal
            visible={isEditModalOpen}
            habitToEdit={habit}
            onClose={() => setIsEditModalOpen(false)}
            onSubmit={() => {}}
            onUpdate={(dto) => {
              onUpdateHabit(dto);
              setIsEditModalOpen(false);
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
    backgroundColor: ThemeColors.background,
  },
  container: {
    flex: 1,
    backgroundColor: ThemeColors.background,
  },
  header: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
  },
  headerCircleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: ThemeColors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: ThemeColors.textPrimary,
    marginLeft: 4,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  metaIconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaTextContainer: {
    flex: 1,
  },
  metaDescription: {
    fontSize: 15,
    color: '#E6E8EC',
    lineHeight: 20,
    fontWeight: '500',
  },
  metaSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: ThemeColors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  primaryCta: {
    marginTop: 12,
    width: '100%',
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryCtaText: {
    fontSize: 16,
    fontWeight: '600',
  },
  statsRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: ThemeColors.cardBackground,
    borderRadius: 14,
    padding: 12,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: ThemeColors.textPrimary,
    lineHeight: 28,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: ThemeColors.textSecondary,
    marginTop: 2,
  },
  pastYearCard: {
    marginTop: 12,
    backgroundColor: ThemeColors.cardBackground,
    borderRadius: 16,
    padding: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: ThemeColors.textPrimary,
  },
  cardSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: ThemeColors.textSecondary,
  },
  pastYearGridWrapper: {
    position: 'relative',
    overflow: 'hidden',
  },
  pastYearScrollContent: {
    paddingRight: 2,
  },
  pastYearColumnsRow: {
    flexDirection: 'row',
    gap: 3,
  },
  pastYearColumn: {
    flexDirection: 'column',
    gap: 3,
  },
  gridCell: {
    width: 16,
    height: 16,
    borderRadius: 4,
  },
  todayRing: {
    borderWidth: 2,
    borderColor: ThemeColors.textPrimary,
  },
  leftFadeOverlay: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 24,
    backgroundColor: 'rgba(26, 28, 33, 0.6)',
  },
  thisWeekCard: {
    marginTop: 12,
    backgroundColor: ThemeColors.cardBackground,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  thisWeekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  dayCol: {
    alignItems: 'center',
  },
  dayColLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: ThemeColors.textSecondary,
    marginBottom: 6,
  },
  dayCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayDayCircleRing: {
    borderWidth: 2,
    borderColor: ThemeColors.textPrimary,
  },
  chartsRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
  },
  chartCard: {
    flex: 1,
    backgroundColor: ThemeColors.cardBackground,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  barsContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  weekdayBar: {
    width: 14,
    borderRadius: 3,
  },
  monthBar: {
    width: 7,
    borderRadius: 2,
  },
  chartLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  monthLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  chartBottomLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: ThemeColors.textSecondary,
    textAlign: 'center',
  },
  bottomButtonsRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    backgroundColor: ThemeColors.cardBackground,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: ThemeColors.textPrimary,
  },
});
