import React, { useEffect, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { getTodayISODate } from '../../core/services/date.utils';
import {
  CheckmarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '../components/common/SvgIcons';
import { useHabitsViewModel } from '../hooks/useHabitsViewModel';
import { useSettingsViewModel } from '../hooks/useSettingsViewModel';
import { useThemeColors } from '../theme/ThemeContext';
import { HeroModal } from '../components/modals/HeroModal';
import { TimePickerSheet } from '../components/modals/TimePickerSheet';
import { TilestreakLogo } from '../components/common/TilestreakLogo';
import { hapticsService } from '../../services/haptics';

export function CheckInScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { habits, toggleToday } = useHabitsViewModel();
  const {
    settings,
    toggleDailyCheckIn,
    setDailyCheckInTime,
  } = useSettingsViewModel();

  const isEnabled = settings.dailyCheckInEnabled;
  const checkInTime = settings.dailyCheckInTime;

  const [isTimePickerVisible, setIsTimePickerVisible] = useState(false);
  const [isDoneModalVisible, setIsDoneModalVisible] = useState(false);

  // Custom switch animation
  const [switchAnim] = useState(new Animated.Value(isEnabled ? 23 : 3));

  useEffect(() => {
    Animated.timing(switchAnim, {
      toValue: isEnabled ? 23 : 3,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [isEnabled, switchAnim]);

  // Format time and AM/PM
  const timeParts = checkInTime.split(' ');
  const timeDigits = timeParts[0] || '9:00';
  const timePeriod = timeParts[1] || 'PM';

  // Completion calculation for "AFTER TAPPING IT"
  const todayStr = getTodayISODate();
  const activeHabits = habits.filter((h) => !h.isArchived);
  const completedCount = activeHabits.filter(
    (h) => h.completedDates && Boolean(h.completedDates[todayStr]),
  ).length;
  const totalCount = activeHabits.length;

  const handleTimePicker = () => {
    hapticsService.light();
    setIsTimePickerVisible(true);
  };

  const handleSaveTime = (time: string, ampm: 'AM' | 'PM') => {
    hapticsService.light();
    setDailyCheckInTime(`${time} ${ampm}`);
    setIsTimePickerVisible(false);
  };

  const handleDone = () => {
    hapticsService.success();
    setIsDoneModalVisible(true);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header (44px) */}
        <View style={styles.header}>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: colors.buttonBackground }]}
            onPress={() => router.back()}
            accessibilityLabel="Back"
            activeOpacity={0.7}>
            <ChevronLeftIcon size={22} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Daily check-in</Text>
        </View>

        {/* Scrollable Content */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 24, 40) },
          ]}
          showsVerticalScrollIndicator={false}>
          {/* Card 1: Toggle & Time */}
          <View style={[styles.configCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle, borderWidth: 1 }]}>
            {/* Row 1: Remind me every day */}
            <View style={styles.configRowTop}>
              <View style={styles.configTextContainer}>
                <Text style={[styles.configTitle, { color: colors.textPrimary }]}>Remind me every day</Text>
                <Text style={[styles.configSubtitle, { color: colors.textSecondary }]}>
                  One nudge to review all your habits
                </Text>
              </View>

              <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: isEnabled }}
                accessibilityLabel="Remind me every day"
                onPress={() => {
                  hapticsService.light();
                  toggleDailyCheckIn();
                }}
                style={[
                  styles.switchTrack,
                  { backgroundColor: isEnabled ? '#4CAF50' : colors.buttonBackground },
                ]}>
                <Animated.View style={[styles.switchThumb, { left: switchAnim, backgroundColor: colors.textPrimary }]} />
              </Pressable>
            </View>

            {/* Row 2: Time Button */}
            <TouchableOpacity
              style={[styles.timeButton, { borderTopColor: colors.borderSubtle }]}
              activeOpacity={0.7}
              onPress={handleTimePicker}
              accessibilityRole="button"
              accessibilityLabel={`Time, ${checkInTime}`}>
              <Text style={[styles.timeLabel, { color: colors.textPrimary }]}>Time</Text>
              <View style={styles.timeValueGroup}>
                <Text style={[styles.timeDigits, { color: colors.textPrimary }]}>{timeDigits} </Text>
                <Text style={[styles.timePeriod, { color: colors.textSecondary }]}>{timePeriod}</Text>
                <ChevronRightIcon size={16} color={colors.textSecondary} strokeWidth={2.2} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Section 2: NOTIFICATION */}
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>NOTIFICATION</Text>
          <View style={[styles.notificationCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle, borderWidth: 1 }]}>
            <View style={styles.notificationHeader}>
              <TilestreakLogo variant="mark" size={20} isDark={colors.isDark} />
              <Text style={[styles.notificationAppMeta, { color: colors.textSecondary }]}>
                Tilestreak · {checkInTime}
              </Text>
            </View>
            <Text style={[styles.notificationTitle, { color: colors.textPrimary }]}>How did today go?</Text>
            <Text style={[styles.notificationBody, { color: colors.textSecondary }]}>
              Tap to log your habits for today.
            </Text>
          </View>

          {/* Section 3: AFTER TAPPING IT */}
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>AFTER TAPPING IT</Text>
          <View style={[styles.sheetPreviewCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle }]}>
            {/* Sheet Handle */}
            <View style={[styles.sheetHandle, { backgroundColor: colors.borderInactive }]} />

            {/* Sheet Title Row */}
            <View style={styles.sheetTitleRow}>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>Today</Text>
              <Text style={[styles.sheetProgressText, { color: colors.textSecondary }]}>
                {completedCount} of {totalCount} done
              </Text>
            </View>

            {/* Habit Rows */}
            <View style={styles.habitsListContainer}>
              {activeHabits.map((habit, index) => {
                const isDone = Boolean(habit.completedDates?.[todayStr]);
                return (
                  <View
                    key={habit.id}
                    style={[
                      styles.habitRow,
                      index > 0 && [styles.habitRowBorderTop, { borderTopColor: colors.borderSubtle }],
                    ]}>
                    <View style={styles.habitRowLeft}>
                      <View
                        style={[
                          styles.habitColorDot,
                          { backgroundColor: habit.color },
                        ]}
                      />
                      <Text style={[styles.habitName, { color: colors.textPrimary }]} numberOfLines={1}>
                        {habit.name}
                      </Text>
                    </View>

                    <TouchableOpacity
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isDone }}
                      accessibilityLabel={`${habit.name}, ${isDone ? 'done today' : 'mark done today'}`}
                      activeOpacity={0.7}
                      onPress={() => {
                        hapticsService.light();
                        toggleToday(habit.id);
                      }}
                      style={[
                        styles.checkButton,
                        isDone
                          ? { backgroundColor: habit.color, borderWidth: 0 }
                          : { backgroundColor: 'transparent', borderWidth: 2, borderColor: colors.borderInactive },
                      ]}>
                      {isDone && (
                        <CheckmarkIcon size={20} color="#0E0F12" strokeWidth={2.6} />
                      )}
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>

            {/* Done Button */}
            <TouchableOpacity
              style={[styles.doneButton, { backgroundColor: colors.fabBackground }]}
              activeOpacity={0.8}
              onPress={handleDone}>
              <Text style={[styles.doneButtonText, { color: colors.fabIcon }]}>Done</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Time Picker Modal Sheet */}
        <TimePickerSheet
          visible={isTimePickerVisible}
          initialTime={timeDigits}
          initialAmpm={timePeriod as 'AM' | 'PM'}
          onClose={() => setIsTimePickerVisible(false)}
          onSave={handleSaveTime}
        />

        {/* Check-in Done Hero Modal */}
        <HeroModal
          visible={isDoneModalVisible}
          onClose={() => {
            setIsDoneModalVisible(false);
            router.back();
          }}
          heroColor="#10B981"
          tagText="DAILY CHECK-IN"
          icon={<CheckmarkIcon size={34} color="#FFFFFF" strokeWidth={3} />}
          title="Check-in Complete"
          description={
            completedCount === totalCount
              ? 'Awesome! All habits are completed for today.'
              : `Logged ${completedCount} of ${totalCount} habits for today.`
          }
          primaryButton={{
            text: 'Great 👍',
            onPress: () => {
              setIsDoneModalVisible(false);
              router.back();
            },
          }}
        />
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
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    marginLeft: 4,
    fontSize: 18,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  configCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  configRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  configTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  configTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  configSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  switchTrack: {
    position: 'relative',
    width: 52,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
  },
  switchThumb: {
    position: 'absolute',
    top: 3,
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  timeButton: {
    height: 56,
    borderTopWidth: 1,
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  timeLabel: {
    fontSize: 15,
  },
  timeValueGroup: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  timeDigits: {
    fontSize: 20,
    fontWeight: '700',
  },
  timePeriod: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: -4,
    marginRight: 4,
  },
  sectionHeader: {
    marginTop: 22,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    marginHorizontal: 4,
  },
  notificationCard: {
    marginTop: 8,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notificationAppMeta: {
    fontSize: 12,
    fontWeight: '500',
  },
  notificationTitle: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '600',
  },
  notificationBody: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 2,
  },
  sheetPreviewCard: {
    marginTop: 8,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
    borderWidth: 1,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
  },
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  sheetProgressText: {
    fontSize: 12,
    fontWeight: '500',
  },
  habitsListContainer: {
    marginVertical: 4,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
  },
  habitRowBorderTop: {
    borderTopWidth: 1,
  },
  habitRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  habitColorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  habitName: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  checkButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButton: {
    marginTop: 8,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
