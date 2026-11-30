import React, { useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  BellIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  SparklesIcon,
} from '../components/common/SvgIcons';
import { TimePickerSheet } from '../components/modals/TimePickerSheet';
import { useSettingsViewModel } from '../hooks/useSettingsViewModel';
import { useStore } from '../../store/useStore';
import { useThemeColors } from '../theme/ThemeContext';
import { hapticsService } from '../../services/haptics';

export function DailyCheckInSettingsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { settings, toggleDailyCheckIn, setDailyCheckInTime } = useSettingsViewModel();
  const [showTimePicker, setShowTimePicker] = useState(false);

  const isEnabled = settings.dailyCheckInEnabled;
  const currentTime = settings.dailyCheckInTime || '9:00 PM';

  // Animated switch knob
  const [knobAnim] = useState(new Animated.Value(isEnabled ? 23 : 3));

  React.useEffect(() => {
    Animated.timing(knobAnim, {
      toValue: isEnabled ? 23 : 3,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [knobAnim, isEnabled]);

  const handleToggle = () => {
    hapticsService.light();
    toggleDailyCheckIn();
    useStore.getState().setSetting('checkInEnabled', !isEnabled);
  };

  const handleSaveTime = (time: string, ampm: 'AM' | 'PM') => {
    hapticsService.light();
    const formatted = `${time} ${ampm}`;
    setDailyCheckInTime(formatted);
    // Convert to 24h for store
    let [hStr, mStr] = time.split(':');
    let h = parseInt(hStr || '21', 10);
    const m = mStr || '00';
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    const time24 = `${String(h).padStart(2, '0')}:${m}`;
    useStore.getState().setSetting('checkInTime', time24);
    setShowTimePicker(false);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: colors.buttonBackground }]}
            onPress={() => router.back()}
            accessibilityLabel="Back to Settings"
            activeOpacity={0.7}>
            <ChevronLeftIcon size={22} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Daily check-in</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Content */}
        <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          {/* Settings Group */}
          <View
            style={[
              styles.cardGroup,
              { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
            ]}>
            {/* Toggle Row */}
            <Pressable
              style={styles.row}
              onPress={handleToggle}
              accessibilityRole="switch"
              accessibilityState={{ checked: isEnabled }}
              accessibilityLabel="Daily check-in reminder">
              <View style={[styles.iconBubble, { backgroundColor: colors.buttonBackground }]}>
                <BellIcon size={20} color="#3B82F6" strokeWidth={2} />
              </View>
              <View style={styles.textContainer}>
                <Text style={[styles.title, { color: colors.textPrimary }]}>Daily Reminder</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  {isEnabled ? `Active every day` : 'Disabled'}
                </Text>
              </View>

              {/* Custom Switch */}
              <View
                style={[
                  styles.switchTrack,
                  { backgroundColor: isEnabled ? '#4CAF50' : colors.buttonBackground },
                ]}>
                <Animated.View style={[styles.switchThumb, { left: knobAnim }]} />
              </View>
            </Pressable>

            {/* Time Row (when enabled) */}
            {isEnabled && (
              <Pressable
                style={({ pressed }) => [
                  styles.row,
                  styles.rowBorder,
                  { borderTopColor: colors.borderSubtle },
                  pressed && { opacity: 0.8 },
                ]}
                onPress={() => setShowTimePicker(true)}
                accessibilityRole="button"
                accessibilityLabel={`Reminder time, currently set to ${currentTime}`}>
                <View style={[styles.iconBubble, { backgroundColor: colors.buttonBackground }]}>
                  <ClockIcon size={20} color="#10B981" strokeWidth={2} />
                </View>
                <View style={styles.textContainer}>
                  <Text style={[styles.title, { color: colors.textPrimary }]}>Reminder Time</Text>
                  <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Evening review</Text>
                </View>

                <View style={styles.timeRight}>
                  <View style={[styles.timeBadge, { backgroundColor: colors.buttonBackground }]}>
                    <Text style={[styles.timeText, { color: colors.textPrimary }]}>{currentTime}</Text>
                  </View>
                  <ChevronRightIcon size={18} color={colors.textSecondary} strokeWidth={2} />
                </View>
              </Pressable>
            )}
          </View>

          {/* Quick Action Button */}
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.buttonBackground }]}
            activeOpacity={0.8}
            onPress={() => router.push('/checkin')}>
            <SparklesIcon size={18} color="#4CAF50" strokeWidth={2.2} />
            <Text style={[styles.actionButtonText, { color: colors.textPrimary }]}>
              Open Check-in Now
            </Text>
          </TouchableOpacity>
        </View>

        {/* Time Picker Sheet */}
        <TimePickerSheet
          visible={showTimePicker}
          initialTime={currentTime.replace(/ AM| PM/i, '')}
          initialAmPm={currentTime.includes('AM') ? 'AM' : 'PM'}
          habitColor="#4CAF50"
          onClose={() => setShowTimePicker(false)}
          onSave={handleSaveTime}
          onTurnOff={() => {
            handleToggle();
            setShowTimePicker(false);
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
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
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
    paddingVertical: 16,
    minHeight: 68,
  },
  rowBorder: {
    borderTopWidth: 1,
  },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 13,
  },
  switchTrack: {
    width: 46,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    position: 'relative',
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    position: 'absolute',
  },
  timeRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  timeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
    height: 50,
    borderRadius: 14,
  },
  actionButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
