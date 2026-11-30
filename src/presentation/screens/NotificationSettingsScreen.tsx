import React, { useState } from 'react';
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
import {
  BellIcon,
  CheckmarkIcon,
  ChevronLeftIcon,
  MusicIcon,
  ZapIcon,
} from '../components/common/SvgIcons';
import { useSettingsViewModel } from '../hooks/useSettingsViewModel';
import { useStore } from '../../store/useStore';
import { ensurePermission } from '../../services/notifications';
import { reminderAlertService } from '../../services/reminderAlertService';
import { useThemeColors } from '../theme/ThemeContext';
import { HeroModal } from '../components/modals/HeroModal';
import { ReminderTuneOption, ReminderVibrationOption } from '../../core/domain/models/settings.model';
import { audioService } from '../../services/audioService';
import { hapticsService } from '../../services/haptics';

const TUNE_OPTIONS: { id: ReminderTuneOption; label: string }[] = [
  { id: 'Default', label: 'Default Bell' },
  { id: 'Gentle', label: 'Gentle Chime' },
  { id: 'Energetic', label: 'Energetic Pulse' },
  { id: 'Zen', label: 'Zen Gong' },
];

const VIBRATION_OPTIONS: { id: ReminderVibrationOption; label: string }[] = [
  { id: 'Pulse', label: 'Pulse' },
  { id: 'Double', label: 'Double Beat' },
  { id: 'Strong', label: 'Strong Alert' },
  { id: 'Default', label: 'Standard' },
];

export function NotificationSettingsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const {
    settings,
    toggleNotifications,
    setReminderSound,
    setReminderTune,
    setReminderVibration,
    setReminderVibrationPattern,
  } = useSettingsViewModel();

  const isMasterAllowed = settings.notificationsAllowed;
  const isSoundEnabled = settings.reminderSound;
  const isVibrationEnabled = settings.reminderVibration;

  // Master switch knob animation
  const [masterKnobAnim] = useState(new Animated.Value(isMasterAllowed ? 23 : 3));
  React.useEffect(() => {
    Animated.timing(masterKnobAnim, {
      toValue: isMasterAllowed ? 23 : 3,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [masterKnobAnim, isMasterAllowed]);

  // Sound switch knob animation
  const [soundKnobAnim] = useState(new Animated.Value(isSoundEnabled ? 23 : 3));
  React.useEffect(() => {
    Animated.timing(soundKnobAnim, {
      toValue: isSoundEnabled ? 23 : 3,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [soundKnobAnim, isSoundEnabled]);

  // Vibration switch knob animation
  const [vibeKnobAnim] = useState(new Animated.Value(isVibrationEnabled ? 23 : 3));
  React.useEffect(() => {
    Animated.timing(vibeKnobAnim, {
      toValue: isVibrationEnabled ? 23 : 3,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [vibeKnobAnim, isVibrationEnabled]);

  const [permissionModalVisible, setPermissionModalVisible] = useState(false);

  const handleMasterToggle = async () => {
    hapticsService.light();
    if (!isMasterAllowed) {
      const granted = await ensurePermission();
      if (!granted) {
        setPermissionModalVisible(true);
      }
    }
    toggleNotifications();
    useStore.getState().setSetting('onboarded', true);
  };

  const handleSoundToggle = () => {
    hapticsService.light();
    const nextVal = !isSoundEnabled;
    setReminderSound(nextVal);
    if (nextVal) {
      audioService.playTune(settings.reminderTune || 'Default').catch(() => {});
    }
  };

  const handleVibrationToggle = () => {
    hapticsService.light();
    setReminderVibration(!isVibrationEnabled);
  };

  const handleSelectVibration = (pattern: ReminderVibrationOption) => {
    setReminderVibrationPattern(pattern);
    reminderAlertService.playVibration(pattern);
  };

  const handleSelectTune = (tune: ReminderTuneOption) => {
    hapticsService.light();
    setReminderTune(tune);
    audioService.playTune(tune).catch(() => {});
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
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Notifications</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 24, 40) },
          ]}
          showsVerticalScrollIndicator={false}>
          {/* Master Switch Card */}
          <View
            style={[
              styles.cardGroup,
              { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
            ]}>
            <Pressable
              style={styles.row}
              onPress={handleMasterToggle}
              accessibilityRole="switch"
              accessibilityState={{ checked: isMasterAllowed }}
              accessibilityLabel="Allow notifications">
              <View style={[styles.iconBubble, { backgroundColor: colors.buttonBackground }]}>
                <BellIcon size={20} color="#3B82F6" strokeWidth={2} />
              </View>
              <View style={styles.textContainer}>
                <Text style={[styles.title, { color: colors.textPrimary }]}>Allow Notifications</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  {isMasterAllowed ? 'Active' : 'Disabled'}
                </Text>
              </View>

              <View
                style={[
                  styles.switchTrack,
                  { backgroundColor: isMasterAllowed ? '#4CAF50' : colors.buttonBackground },
                ]}>
                <Animated.View style={[styles.switchThumb, { left: masterKnobAnim }]} />
              </View>
            </Pressable>
          </View>

          {isMasterAllowed && (
            <>
              {/* Sounds & Tunes Group */}
              <View
                style={[
                  styles.cardGroup,
                  styles.groupMargin,
                  { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
                ]}>
                {/* Sound Toggle Row */}
                <Pressable
                  style={styles.row}
                  onPress={handleSoundToggle}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: isSoundEnabled }}
                  accessibilityLabel="Sound and chimes">
                  <View style={[styles.iconBubble, { backgroundColor: colors.buttonBackground }]}>
                    <MusicIcon size={20} color="#10B981" strokeWidth={2} />
                  </View>
                  <View style={styles.textContainer}>
                    <Text style={[styles.title, { color: colors.textPrimary }]}>Sound & Chimes</Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                      {isSoundEnabled ? settings.reminderTune : 'Muted'}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.switchTrack,
                      { backgroundColor: isSoundEnabled ? '#4CAF50' : colors.buttonBackground },
                    ]}>
                    <Animated.View style={[styles.switchThumb, { left: soundKnobAnim }]} />
                  </View>
                </Pressable>

                {/* Tune Options List */}
                {isSoundEnabled && (
                  <View style={[styles.subGroup, { borderTopColor: colors.borderSubtle }]}>
                    {TUNE_OPTIONS.map((item, idx) => {
                      const isSel = settings.reminderTune === item.id;
                      return (
                        <Pressable
                          key={item.id}
                          style={({ pressed }) => [
                            styles.subRow,
                            idx > 0 && [styles.subRowBorder, { borderTopColor: colors.borderSubtle }],
                            pressed && { opacity: 0.8 },
                          ]}
                          onPress={() => handleSelectTune(item.id)}>
                          <Text
                            style={[
                              styles.subRowTitle,
                              { color: isSel ? '#4CAF50' : colors.textPrimary, fontWeight: isSel ? '600' : '400' },
                            ]}>
                            {item.label}
                          </Text>
                          {isSel && <CheckmarkIcon size={18} color="#4CAF50" strokeWidth={2.4} />}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Vibrations Group */}
              <View
                style={[
                  styles.cardGroup,
                  styles.groupMargin,
                  { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
                ]}>
                {/* Vibration Toggle Row */}
                <Pressable
                  style={styles.row}
                  onPress={handleVibrationToggle}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: isVibrationEnabled }}
                  accessibilityLabel="Vibrate on alerts">
                  <View style={[styles.iconBubble, { backgroundColor: colors.buttonBackground }]}>
                    <ZapIcon size={20} color="#F59E0B" strokeWidth={2} />
                  </View>
                  <View style={styles.textContainer}>
                    <Text style={[styles.title, { color: colors.textPrimary }]}>Vibration</Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                      {isVibrationEnabled ? settings.reminderVibrationPattern : 'Off'}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.switchTrack,
                      { backgroundColor: isVibrationEnabled ? '#4CAF50' : colors.buttonBackground },
                    ]}>
                    <Animated.View style={[styles.switchThumb, { left: vibeKnobAnim }]} />
                  </View>
                </Pressable>

                {/* Vibration Pattern Options */}
                {isVibrationEnabled && (
                  <View style={[styles.subGroup, { borderTopColor: colors.borderSubtle }]}>
                    {VIBRATION_OPTIONS.map((item, idx) => {
                      const isSel = settings.reminderVibrationPattern === item.id;
                      return (
                        <Pressable
                          key={item.id}
                          style={({ pressed }) => [
                            styles.subRow,
                            idx > 0 && [styles.subRowBorder, { borderTopColor: colors.borderSubtle }],
                            pressed && { opacity: 0.8 },
                          ]}
                          onPress={() => handleSelectVibration(item.id)}>
                          <Text
                            style={[
                              styles.subRowTitle,
                              { color: isSel ? '#4CAF50' : colors.textPrimary, fontWeight: isSel ? '600' : '400' },
                            ]}>
                            {item.label}
                          </Text>
                          {isSel && <CheckmarkIcon size={18} color="#4CAF50" strokeWidth={2.4} />}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            </>
          )}
        </ScrollView>

        {/* Permission Required Hero Modal */}
        <HeroModal
          visible={permissionModalVisible}
          onClose={() => setPermissionModalVisible(false)}
          heroColor="#F59E0B"
          tagText="NOTIFICATIONS"
          icon={<BellIcon size={34} color="#FFFFFF" strokeWidth={2} />}
          title="Enable Notifications"
          description="Turn on notifications in your device settings to receive timely habit reminders."
          primaryButton={{
            text: 'Got It',
            onPress: () => setPermissionModalVisible(false),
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  cardGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  groupMargin: {
    marginTop: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 64,
  },
  rowBorder: {
    borderTopWidth: 1,
  },
  subGroup: {
    borderTopWidth: 1,
    paddingLeft: 56,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 16,
    paddingVertical: 12,
    minHeight: 46,
  },
  subRowBorder: {
    borderTopWidth: 1,
  },
  subRowTitle: {
    fontSize: 15,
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
    marginLeft: 12,
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    position: 'absolute',
  },
});
