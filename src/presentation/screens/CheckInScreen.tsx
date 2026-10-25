import React, { useEffect, useState } from 'react';
import {
  Alert,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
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

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

function TilestreakMiniLogo() {
  return (
    <View style={styles.miniLogoContainer}>
      <View style={styles.miniLogoRow}>
        <View style={[styles.miniLogoTile, { backgroundColor: '#0E0F12' }]} />
        <View style={[styles.miniLogoTile, { backgroundColor: '#4CAF50' }]} />
      </View>
      <View style={styles.miniLogoRow}>
        <View style={[styles.miniLogoTile, { backgroundColor: '#4CAF50' }]} />
        <View style={[styles.miniLogoTile, { backgroundColor: '#0E0F12' }]} />
      </View>
    </View>
  );
}

export function CheckInScreen() {
  const insets = useSafeAreaInsets();
  const { habits, toggleToday } = useHabitsViewModel();
  const {
    settings,
    toggleDailyCheckIn,
    setDailyCheckInTime,
  } = useSettingsViewModel();

  const isEnabled = settings.dailyCheckInEnabled;
  const checkInTime = settings.dailyCheckInTime;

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
    Alert.alert(
      'Daily Check-in Time',
      'Select when you would like to be reminded to review and log your habits:',
      [
        {
          text: '7:00 PM',
          onPress: () => setDailyCheckInTime('7:00 PM'),
        },
        {
          text: '8:00 PM',
          onPress: () => setDailyCheckInTime('8:00 PM'),
        },
        {
          text: '8:30 PM',
          onPress: () => setDailyCheckInTime('8:30 PM'),
        },
        {
          text: '9:00 PM (Default)',
          onPress: () => setDailyCheckInTime('9:00 PM'),
        },
        {
          text: '9:30 PM',
          onPress: () => setDailyCheckInTime('9:30 PM'),
        },
        {
          text: '10:00 PM',
          onPress: () => setDailyCheckInTime('10:00 PM'),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  const handleDone = () => {
    Alert.alert(
      'Check-in Saved',
      `You've logged ${completedCount} of ${totalCount} habits for today. Great job!`,
      [
        {
          text: 'Done',
          onPress: () => router.back(),
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        {/* Header (44px) */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            accessibilityLabel="Back"
            activeOpacity={0.7}>
            <ChevronLeftIcon size={22} color="#F2F3F5" strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Daily check-in</Text>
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
          <View style={styles.configCard}>
            {/* Row 1: Remind me every day */}
            <View style={styles.configRowTop}>
              <View style={styles.configTextContainer}>
                <Text style={styles.configTitle}>Remind me every day</Text>
                <Text style={styles.configSubtitle}>
                  One nudge to review all your habits
                </Text>
              </View>

              <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: isEnabled }}
                accessibilityLabel="Remind me every day"
                onPress={toggleDailyCheckIn}
                style={[
                  styles.switchTrack,
                  { backgroundColor: isEnabled ? '#4CAF50' : '#2F323A' },
                ]}>
                <Animated.View style={[styles.switchThumb, { left: switchAnim }]} />
              </Pressable>
            </View>

            {/* Row 2: Time Button */}
            <TouchableOpacity
              style={styles.timeButton}
              activeOpacity={0.7}
              onPress={handleTimePicker}
              accessibilityRole="button"
              accessibilityLabel={`Time, ${checkInTime}`}>
              <Text style={styles.timeLabel}>Time</Text>
              <View style={styles.timeValueGroup}>
                <Text style={styles.timeDigits}>{timeDigits} </Text>
                <Text style={styles.timePeriod}>{timePeriod}</Text>
                <ChevronRightIcon size={16} color="#9A9EA8" strokeWidth={2.2} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Section 2: NOTIFICATION */}
          <Text style={styles.sectionHeader}>NOTIFICATION</Text>
          <View style={styles.notificationCard}>
            <View style={styles.notificationHeader}>
              <TilestreakMiniLogo />
              <Text style={styles.notificationAppMeta}>
                Tilestreak · {checkInTime}
              </Text>
            </View>
            <Text style={styles.notificationTitle}>How did today go?</Text>
            <Text style={styles.notificationBody}>
              Tap to log your habits for today.
            </Text>
          </View>

          {/* Section 3: AFTER TAPPING IT */}
          <Text style={styles.sectionHeader}>AFTER TAPPING IT</Text>
          <View style={styles.sheetPreviewCard}>
            {/* Sheet Handle */}
            <View style={styles.sheetHandle} />

            {/* Sheet Title Row */}
            <View style={styles.sheetTitleRow}>
              <Text style={styles.sheetTitle}>Today</Text>
              <Text style={styles.sheetProgressText}>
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
                      index > 0 && styles.habitRowBorderTop,
                    ]}>
                    <View style={styles.habitRowLeft}>
                      <View
                        style={[
                          styles.habitColorDot,
                          { backgroundColor: habit.color },
                        ]}
                      />
                      <Text style={styles.habitName} numberOfLines={1}>
                        {habit.name}
                      </Text>
                    </View>

                    <TouchableOpacity
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isDone }}
                      accessibilityLabel={`${habit.name}, ${isDone ? 'done today' : 'mark done today'}`}
                      activeOpacity={0.7}
                      onPress={() => toggleToday(habit.id)}
                      style={[
                        styles.checkButton,
                        isDone
                          ? { backgroundColor: habit.color, borderWidth: 0 }
                          : { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#7A7E89' },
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
              style={styles.doneButton}
              activeOpacity={0.8}
              onPress={handleDone}>
              <Text style={styles.doneButtonText}>Done</Text>
            </TouchableOpacity>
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
    backgroundColor: '#1A1C21',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    marginLeft: 4,
    fontSize: 18,
    fontWeight: '600',
    color: '#F2F3F5',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  configCard: {
    backgroundColor: '#1A1C21',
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
    color: '#F2F3F5',
  },
  configSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9A9EA8',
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
    backgroundColor: '#F2F3F5',
  },
  timeButton: {
    height: 56,
    borderTopWidth: 1,
    borderTopColor: '#2F323A',
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  timeLabel: {
    fontSize: 15,
    color: '#F2F3F5',
  },
  timeValueGroup: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  timeDigits: {
    fontSize: 20,
    fontWeight: '700',
    color: '#F2F3F5',
  },
  timePeriod: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9A9EA8',
    marginLeft: -4,
    marginRight: 4,
  },
  sectionHeader: {
    marginTop: 22,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    color: '#9A9EA8',
    marginHorizontal: 4,
  },
  notificationCard: {
    marginTop: 8,
    backgroundColor: '#1A1C21',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniLogoContainer: {
    width: 20,
    height: 20,
    borderRadius: 5,
    backgroundColor: '#F2F3F5',
    padding: 3,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
  },
  miniLogoRow: {
    flexDirection: 'row',
    gap: 2,
  },
  miniLogoTile: {
    width: 5,
    height: 5,
    borderRadius: 1,
  },
  notificationAppMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9A9EA8',
  },
  notificationTitle: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '600',
    color: '#F2F3F5',
  },
  notificationBody: {
    fontSize: 14,
    color: '#C4C7CF',
    lineHeight: 20,
    marginTop: 2,
  },
  sheetPreviewCard: {
    marginTop: 8,
    backgroundColor: '#1A1C21',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
    borderWidth: 1,
    borderColor: '#2F323A',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#4A4E58',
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
    color: '#F2F3F5',
  },
  sheetProgressText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9A9EA8',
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
    borderTopColor: '#2F323A',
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
    color: '#F2F3F5',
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
    backgroundColor: '#F2F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0E0F12',
  },
});
