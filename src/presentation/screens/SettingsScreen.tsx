import React from 'react';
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
import { ChevronLeftIcon, ChevronRightIcon } from '../components/common/SvgIcons';
import { useHabitsViewModel } from '../hooks/useHabitsViewModel';
import { useSettingsViewModel } from '../hooks/useSettingsViewModel';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface SettingRowProps {
  label: string;
  hasValue?: boolean;
  value?: string;
  isPro?: boolean;
  isSwitch?: boolean;
  switchValue?: boolean;
  onToggleSwitch?: () => void;
  chevron?: boolean;
  isFirst?: boolean;
  onPress?: () => void;
}

function SettingRow({
  label,
  hasValue = false,
  value = '',
  isPro = false,
  isSwitch = false,
  switchValue = false,
  onToggleSwitch,
  chevron = true,
  isFirst = false,
  onPress,
}: SettingRowProps) {
  // Animated knob position for the custom switch matching mockup
  const [knobAnim] = React.useState(new Animated.Value(switchValue ? 23 : 3));

  React.useEffect(() => {
    Animated.timing(knobAnim, {
      toValue: switchValue ? 23 : 3,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [knobAnim, switchValue]);

  const content = (
    <View style={[styles.row, !isFirst && styles.rowBorderTop]}>
      <Text style={styles.rowLabel}>{label}</Text>

      <View style={styles.rowRight}>
        {hasValue && <Text style={styles.rowValue}>{value}</Text>}

        {isPro && (
          <View style={styles.proBadge}>
            <Text style={styles.proBadgeText}>PRO</Text>
          </View>
        )}

        {isSwitch && (
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: switchValue }}
            accessibilityLabel={label}
            onPress={onToggleSwitch}
            style={[
              styles.switchTrack,
              { backgroundColor: switchValue ? '#4CAF50' : '#2F323A' },
            ]}>
            <Animated.View style={[styles.switchThumb, { left: knobAnim }]} />
          </Pressable>
        )}

        {chevron && <ChevronRightIcon size={16} color="#9A9EA8" strokeWidth={2.2} />}
      </View>
    </View>
  );

  if (isSwitch) {
    return content;
  }

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}>
      {content}
    </TouchableOpacity>
  );
}

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { archivedHabits, resetDemoData, clearAllHabits } = useHabitsViewModel();
  const {
    settings,
    toggleHaptics,
    setWeekStartsOn,
    setTheme,
    toggleDailyCheckIn,
    setDailyCheckInTime,
    toggleNotifications,
    setIsPro,
  } = useSettingsViewModel();

  const handleUpgrade = () => {
    Alert.alert(
      'Tilestreak Pro',
      'Upgrade to Pro for $4.99 (one-time purchase):\n\n• Unlimited habits (Free tier has a 4-habit limit)\n• Interactive home screen widgets\n• Automatic cloud backups & sync\n• All premium themes & icon palettes\n• Detailed trend reports',
      [
        {
          text: 'Upgrade Now ($4.99)',
          onPress: () => {
            setIsPro(true);
            Alert.alert(
              'Welcome to Pro!',
              'Thank you for upgrading! All Tilestreak Pro features are now unlocked on this device.',
            );
          },
        },
        { text: 'Maybe Later', style: 'cancel' },
      ],
    );
  };

  const handleRestorePurchases = () => {
    Alert.alert('Restore Purchases', 'Restoring purchases from App Store / Google Play...', [
      {
        text: 'OK',
        onPress: () => {
          setIsPro(true);
          Alert.alert(
            'Purchases Restored',
            'Your previous purchases have been successfully restored.',
          );
        },
      },
    ]);
  };

  const handleWeekStartsOn = () => {
    Alert.alert(
      'Week starts on',
      'Choose the first day of the week for streak calculations and calendar grids.',
      [
        { text: 'Monday', onPress: () => setWeekStartsOn('Monday') },
        { text: 'Sunday', onPress: () => setWeekStartsOn('Sunday') },
        { text: 'Saturday', onPress: () => setWeekStartsOn('Saturday') },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  const handleTheme = () => {
    Alert.alert('Theme', 'Choose your preferred appearance.', [
      { text: 'System', onPress: () => setTheme('System') },
      { text: 'Dark', onPress: () => setTheme('Dark') },
      { text: 'Light', onPress: () => setTheme('Light') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleDailyCheckIn = () => {
    Alert.alert(
      'Daily Check-in',
      `Current schedule: ${settings.dailyCheckInEnabled ? `Active at ${settings.dailyCheckInTime}` : 'Disabled'}`,
      [
        {
          text: settings.dailyCheckInEnabled ? 'Turn Off' : 'Turn On',
          onPress: () => toggleDailyCheckIn(),
        },
        {
          text: 'Set to 8:00 PM',
          onPress: () => {
            setDailyCheckInTime('8:00 PM');
            if (!settings.dailyCheckInEnabled) toggleDailyCheckIn();
          },
        },
        {
          text: 'Set to 9:00 PM',
          onPress: () => {
            setDailyCheckInTime('9:00 PM');
            if (!settings.dailyCheckInEnabled) toggleDailyCheckIn();
          },
        },
        {
          text: 'Set to 10:00 PM',
          onPress: () => {
            setDailyCheckInTime('10:00 PM');
            if (!settings.dailyCheckInEnabled) toggleDailyCheckIn();
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  const handleNotifications = () => {
    Alert.alert(
      'Notifications',
      `Notifications are currently ${settings.notificationsAllowed ? 'Allowed' : 'Off'}.`,
      [
        {
          text: settings.notificationsAllowed ? 'Disable Notifications' : 'Allow Notifications',
          onPress: () => toggleNotifications(),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  const handleBackup = () => {
    Alert.alert(
      'Backup and Restore',
      'Cloud backup and restore is a Tilestreak Pro feature. Upgrade to automatically back up your habit streaks and history.',
      [
        { text: 'Upgrade to Pro', onPress: handleUpgrade },
        { text: 'Not Now', style: 'cancel' },
      ],
    );
  };

  const handleRate = () => {
    Alert.alert(
      'Rate Tilestreak',
      'Enjoying Tilestreak? If you find the app helpful, leaving a 5-star review helps us grow and keep improving!',
      [
        { text: 'Rate 5 Stars', onPress: () => {} },
        { text: 'Remind Me Later', style: 'cancel' },
      ],
    );
  };

  const handleSendFeedback = () => {
    Alert.alert(
      'Send Feedback',
      'Have ideas, feature requests, or questions? We would love to hear from you at feedback@tilestreak.app.',
      [{ text: 'OK' }],
    );
  };

  const handlePrivacyPolicy = () => {
    Alert.alert(
      'Privacy Policy & Terms',
      'Tilestreak is private by default. Your habits, daily completions, streak metrics, and notes are stored strictly on your device and are never shared, sold, or used for tracking.',
      [{ text: 'Got it' }],
    );
  };

  const handleResetDemoData = () => {
    Alert.alert(
      'Reset Demo Habits',
      'Reset all habits and completions back to the default demo habits?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Habits',
          style: 'destructive',
          onPress: () => {
            resetDemoData();
            Alert.alert('Habits Reset', 'Demo habits have been restored.');
          },
        },
      ],
    );
  };

  const handleClearAllHabits = () => {
    Alert.alert(
      'Clear All Habits',
      'This will remove all active habits to test the empty state. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => {
            clearAllHabits();
            Alert.alert('Cleared', 'All active habits have been cleared.');
          },
        },
      ],
    );
  };

  const dailyCheckInDisplay = settings.dailyCheckInEnabled
    ? `On, ${settings.dailyCheckInTime}`
    : 'Off';
  const notificationsDisplay = settings.notificationsAllowed ? 'Allowed' : 'Off';
  const archivedCountDisplay = archivedHabits.length.toString();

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
          <Text style={styles.headerTitle}>Settings</Text>
        </View>

        {/* Content list */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 24, 40) },
          ]}
          showsVerticalScrollIndicator={false}>
          {/* Pro Upgrade Card */}
          <View style={styles.proCard}>
            <View style={styles.proCardTop}>
              <View style={styles.proCardText}>
                <Text style={styles.proCardTitle}>Tilestreak Pro</Text>
                <Text style={styles.proCardSubtitle}>
                  Unlimited habits, widgets and backups
                </Text>
              </View>
              <TouchableOpacity
                style={styles.upgradeButton}
                activeOpacity={0.8}
                onPress={handleUpgrade}>
                <Text style={styles.upgradeButtonText}>Upgrade</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.restoreButton}
              activeOpacity={0.7}
              onPress={handleRestorePurchases}>
              <Text style={styles.restoreButtonText}>Restore purchases</Text>
            </TouchableOpacity>
          </View>

          {/* Group 1: GENERAL */}
          <View style={styles.groupContainer}>
            <Text style={styles.groupTitle}>GENERAL</Text>
            <View style={styles.groupCard}>
              <SettingRow
                label="Week starts on"
                hasValue
                value={settings.weekStartsOn}
                chevron
                isFirst
                onPress={handleWeekStartsOn}
              />
              <SettingRow
                label="Theme"
                hasValue
                value={settings.theme}
                chevron
                onPress={handleTheme}
              />
              <SettingRow
                label="Haptics"
                isSwitch
                switchValue={settings.haptics}
                onToggleSwitch={toggleHaptics}
                chevron={false}
              />
            </View>
          </View>

          {/* Group 2: REMINDERS */}
          <View style={styles.groupContainer}>
            <Text style={styles.groupTitle}>REMINDERS</Text>
            <View style={styles.groupCard}>
              <SettingRow
                label="Daily check-in"
                hasValue
                value={dailyCheckInDisplay}
                chevron
                isFirst
                onPress={handleDailyCheckIn}
              />
              <SettingRow
                label="Notifications"
                hasValue
                value={notificationsDisplay}
                chevron
                onPress={handleNotifications}
              />
            </View>
          </View>

          {/* Group 3: DATA */}
          <View style={styles.groupContainer}>
            <Text style={styles.groupTitle}>DATA</Text>
            <View style={styles.groupCard}>
              <SettingRow
                label="Backup and restore"
                isPro
                chevron
                isFirst
                onPress={handleBackup}
              />
              <SettingRow
                label="Archived habits"
                hasValue
                value={archivedCountDisplay}
                chevron
                onPress={() => router.push('/archive')}
              />
            </View>
          </View>

          {/* Group 4: ABOUT */}
          <View style={styles.groupContainer}>
            <Text style={styles.groupTitle}>ABOUT</Text>
            <View style={styles.groupCard}>
              <SettingRow
                label="Rate the app"
                chevron
                isFirst
                onPress={handleRate}
              />
              <SettingRow
                label="Send feedback"
                chevron
                onPress={handleSendFeedback}
              />
              <SettingRow
                label="Privacy policy and terms"
                chevron
                onPress={handlePrivacyPolicy}
              />
              <SettingRow
                label="Version"
                hasValue
                value="1.0.0"
                chevron={false}
              />
            </View>
          </View>

          {/* Group 5: DEVELOPER & DATA TESTING */}
          <View style={styles.groupContainer}>
            <Text style={styles.groupTitle}>DEMO & DATA TESTING</Text>
            <View style={styles.groupCard}>
              <SettingRow
                label="Reset demo habits"
                chevron
                isFirst
                onPress={handleResetDemoData}
              />
              <SettingRow
                label="Clear all habits (Empty state)"
                chevron
                onPress={handleClearAllHabits}
              />
            </View>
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
    paddingTop: 12,
  },
  proCard: {
    backgroundColor: '#1A1C21',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#3A3D46',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 4,
  },
  proCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  proCardText: {
    flex: 1,
  },
  proCardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#F2F3F5',
  },
  proCardSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9A9EA8',
    lineHeight: 17,
    marginTop: 2,
  },
  upgradeButton: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 22,
    backgroundColor: '#F2F3F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  upgradeButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0E0F12',
  },
  restoreButton: {
    marginTop: 6,
    marginLeft: -6,
    height: 36,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  restoreButtonText: {
    color: '#C4C7CF',
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  groupContainer: {
    marginTop: 12,
  },
  groupTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    color: '#9A9EA8',
    marginHorizontal: 4,
    marginBottom: 6,
  },
  groupCard: {
    backgroundColor: '#1A1C21',
    borderRadius: 16,
    overflow: 'hidden',
  },
  row: {
    height: 48,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowBorderTop: {
    borderTopWidth: 1,
    borderTopColor: '#2F323A',
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '400',
    color: '#F2F3F5',
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowValue: {
    fontSize: 14,
    color: '#9A9EA8',
  },
  proBadge: {
    backgroundColor: '#F2F3F5',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  proBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: '#0E0F12',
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
});
