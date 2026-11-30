import React, { useState, useEffect, useCallback } from 'react';
import {
  Animated,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Linking from 'expo-linking';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  CheckmarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HeartIcon,
  ShieldIcon,
  SparklesIcon,
  StarIcon,
} from '../components/common/SvgIcons';
import { useHabitsViewModel } from '../hooks/useHabitsViewModel';
import { useSettingsViewModel } from '../hooks/useSettingsViewModel';
import { restorePurchases } from '../../services/purchases';
import { useThemeColors } from '../theme/ThemeContext';
import { HeroModal } from '../components/modals/HeroModal';
import { TilestreakLogo } from '../components/common/TilestreakLogo';
import { hapticsService } from '../../services/haptics';
import { updateService } from '../../services/updateService';
import { useTranslation } from '../../i18n/useTranslation';
import { AppBlockerModal } from '../components/modals/AppBlockerModal';
import { PermissionsSetupModal } from '../components/modals/PermissionsSetupModal';
import { appBlockerService } from '../../services/appBlockerService';
import { nativeAppBlocker } from '../../services/nativeAppBlocker';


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
  const colors = useThemeColors();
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
    <View style={[styles.row, !isFirst && { borderTopWidth: 1, borderTopColor: colors.borderSubtle }]}>
      <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>{label}</Text>

      <View style={styles.rowRight}>
        {hasValue && <Text style={[styles.rowValue, { color: colors.textSecondary }]}>{value}</Text>}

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
              { backgroundColor: switchValue ? '#4CAF50' : colors.buttonBackground },
            ]}>
            <Animated.View style={[styles.switchThumb, { left: knobAnim }]} />
          </Pressable>
        )}

        {chevron && <ChevronRightIcon size={16} color={colors.textSecondary} strokeWidth={2.2} />}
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
  const colors = useThemeColors();
  const { archivedHabits } = useHabitsViewModel();
  const {
    settings,
    toggleHaptics,
    toggleTileSound,
    setIsPro,
  } = useSettingsViewModel();
  const { t, currentLanguageInfo } = useTranslation();

  type SettingsModalType =
    | 'rate'
    | 'feedback'
    | 'privacy'
    | 'restore'
    | 'restoredSuccess'
    | 'update'
    | null;
  const [activeModal, setActiveModal] = useState<SettingsModalType>(null);
  const [selectedStars, setSelectedStars] = useState(5);
  const [isAppBlockerVisible, setIsAppBlockerVisible] = useState(false);
  const [blockedAppsCount, setBlockedAppsCount] = useState<number>(
    () => appBlockerService.getBlockedAppIds().length
  );
  const [isBlockerMasterEnabled, setIsBlockerMasterEnabled] = useState<boolean>(
    () => appBlockerService.isMasterEnabled()
  );
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [allPermissionsActive, setAllPermissionsActive] = useState(true);

  const checkPermissions = useCallback(async () => {
    if (Platform.OS === 'android') {
      const overlay = await nativeAppBlocker.isOverlayPermissionGranted();
      let notifGranted = false;
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const Notifications = require('expo-notifications');
        const notif = await Notifications.getPermissionsAsync();
        notifGranted = notif.status === 'granted';
      } catch {
        notifGranted = false;
      }
      setAllPermissionsActive(overlay && notifGranted);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      checkPermissions();
    }, 100);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        checkPermissions();
      }
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [checkPermissions]);

  useEffect(() => {
    const unsub = appBlockerService.subscribe(() => {
      setBlockedAppsCount(appBlockerService.getBlockedAppIds().length);
      setIsBlockerMasterEnabled(appBlockerService.isMasterEnabled());
    });
    return unsub;
  }, []);
  const [updateStatus, setUpdateStatus] = useState<{
    checking: boolean;
    title: string;
    description: string;
    canUpdate: boolean;
  }>({
    checking: false,
    title: 'Live Updates',
    description: '',
    canUpdate: false,
  });

  const handleCheckUpdates = async () => {
    hapticsService.light();
    setUpdateStatus({
      checking: true,
      title: 'Checking for Updates',
      description: 'Connecting to update channel...',
      canUpdate: false,
    });
    setActiveModal('update');

    const result = await updateService.checkForUpdate();
    if (result.isAvailable) {
      setUpdateStatus({
        checking: false,
        title: 'New Update Available',
        description: 'A new live update is ready to download and install.',
        canUpdate: true,
      });
    } else {
      setUpdateStatus({
        checking: false,
        title: result.isEnabled ? 'Up to Date' : 'Live Updates',
        description: result.message,
        canUpdate: false,
      });
    }
  };

  const handleApplyUpdate = async () => {
    hapticsService.medium();
    setUpdateStatus({
      checking: true,
      title: 'Applying Update',
      description: 'Restarting app with new bundle...',
      canUpdate: false,
    });
    await updateService.fetchAndApplyUpdate();
  };

  const handleUpgrade = () => {
    router.push('/paywall');
  };

  const handleRestorePurchases = () => {
    setActiveModal('restore');
  };

  const handleExecuteRestore = async () => {
    hapticsService.light();
    const success = await restorePurchases();
    if (success) {
      setIsPro(true);
      setActiveModal('restoredSuccess');
    } else {
      setActiveModal(null);
    }
  };

  const handleWeekStartsOn = () => {
    router.push('/settings/week-start');
  };

  const handleTheme = () => {
    hapticsService.light();
    router.push('/settings/theme');
  };

  const handleDailyCheckIn = () => {
    router.push('/settings/daily-checkin');
  };

  const handleNotifications = () => {
    router.push('/settings/notifications');
  };

  const handleBackup = () => {
    if (!settings.isPro) {
      router.push('/paywall');
      return;
    }
    router.push('/settings/backup');
  };

  const handleRate = () => {
    hapticsService.light();
    setActiveModal('rate');
  };

  const handleRateSubmit = () => {
    hapticsService.success();
    setActiveModal(null);
    Linking.openURL('https://play.google.com/store/apps/details?id=com.tilestreak').catch(() => {});
  };

  const handleSendFeedback = () => {
    hapticsService.light();
    setActiveModal('feedback');
  };

  const handleSendEmail = () => {
    hapticsService.light();
    Linking.openURL('mailto:feedback@tilestreak.app?subject=Tilestreak%20Feedback').catch(() => {});
    setActiveModal(null);
  };

  const handlePrivacyPolicy = () => {
    hapticsService.light();
    setActiveModal('privacy');
  };

  const dailyCheckInDisplay = settings.dailyCheckInEnabled
    ? `On, ${settings.dailyCheckInTime}`
    : 'Off';
  const notificationsDisplay = settings.notificationsAllowed ? 'Allowed' : 'Off';
  const archivedCountDisplay = archivedHabits.length.toString();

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
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>{t.settings.title}</Text>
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
          <View style={[styles.proCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle }]}>
            <View style={styles.proCardTop}>
              <View style={styles.proCardText}>
                <Text style={[styles.proCardTitle, { color: colors.textPrimary }]}>
                  {settings.isPro ? 'Tilestreak Pro' : 'Tilestreak Pro'}
                </Text>
                <Text style={[styles.proCardSubtitle, { color: colors.textSecondary }]}>
                  {settings.isPro
                    ? 'All features, widgets and unlimited habits are unlocked.'
                    : 'Unlimited habits, widgets and backups'}
                </Text>
              </View>
              {settings.isPro ? (
                <View style={styles.proActiveBadge}>
                  <Text style={styles.proActiveBadgeText}>PRO ACTIVE</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={[styles.upgradeButton, { backgroundColor: colors.fabBackground }]}
                  activeOpacity={0.8}
                  onPress={handleUpgrade}>
                  <Text style={[styles.upgradeButtonText, { color: colors.fabIcon }]}>Upgrade</Text>
                </TouchableOpacity>
              )}
            </View>

            {!settings.isPro && (
              <TouchableOpacity
                style={styles.restoreButton}
                activeOpacity={0.7}
                onPress={handleRestorePurchases}>
                <Text style={[styles.restoreButtonText, { color: colors.textSecondary }]}>Restore purchases</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Group 1: GENERAL */}
          <View style={styles.groupContainer}>
            <Text style={[styles.groupTitle, { color: colors.textSecondary }]}>{t.settings.general}</Text>
            <View style={[styles.groupCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle }]}>
              <SettingRow
                label={t.settings.weekStart}
                hasValue
                value={settings.weekStartsOn}
                chevron
                isFirst
                onPress={handleWeekStartsOn}
              />
              <SettingRow
                label={t.settings.theme}
                hasValue
                value={settings.theme}
                chevron
                onPress={handleTheme}
              />
              <SettingRow
                label={t.settings.language}
                hasValue
                value={`${currentLanguageInfo.flag} ${currentLanguageInfo.nativeName}`}
                chevron
                onPress={() => router.push('/settings/language')}
              />
              <SettingRow
                label="App Blocker Shield"
                hasValue
                value={
                  isBlockerMasterEnabled
                    ? blockedAppsCount > 0
                      ? `${blockedAppsCount} Active`
                      : 'None'
                    : 'Off'
                }
                chevron
                onPress={() => router.push('/settings/app-blocker')}
              />
              <SettingRow
                label="Permissions & Access Check"
                hasValue
                value={allPermissionsActive ? 'All Active ✓' : 'Action Needed ⚠️'}
                chevron
                onPress={() => {
                  hapticsService.light();
                  setShowPermissionsModal(true);
                }}
              />
              <SettingRow
                label={t.settings.haptics}
                isSwitch
                switchValue={settings.haptics}
                onToggleSwitch={toggleHaptics}
                chevron={false}
              />
              <SettingRow
                label={t.settings.tileSound}
                isSwitch
                switchValue={settings.tileSound}
                onToggleSwitch={toggleTileSound}
                chevron={false}
              />
            </View>
          </View>

          {/* Group 2: REMINDERS */}
          <View style={styles.groupContainer}>
            <Text style={[styles.groupTitle, { color: colors.textSecondary }]}>REMINDERS</Text>
            <View style={[styles.groupCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle }]}>
              <SettingRow
                label="Daily check-in"
                hasValue
                value={dailyCheckInDisplay}
                chevron
                isFirst
                onPress={handleDailyCheckIn}
              />
              <SettingRow
                label="Notifications & Tunes"
                hasValue
                value={notificationsDisplay}
                chevron
                onPress={handleNotifications}
              />
            </View>
          </View>

          {/* Group 3: DATA */}
          <View style={styles.groupContainer}>
            <Text style={[styles.groupTitle, { color: colors.textSecondary }]}>DATA</Text>
            <View style={[styles.groupCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle }]}>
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
            <Text style={[styles.groupTitle, { color: colors.textSecondary }]}>{t.settings.about}</Text>
            <View style={[styles.groupCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle }]}>
              <SettingRow
                label={t.settings.rateApp}
                chevron
                isFirst
                onPress={handleRate}
              />
              <SettingRow
                label={t.settings.feedback}
                chevron
                onPress={handleSendFeedback}
              />
              <SettingRow
                label={t.settings.privacy}
                chevron
                onPress={handlePrivacyPolicy}
              />
              <SettingRow
                label={t.settings.checkUpdates}
                chevron
                onPress={handleCheckUpdates}
              />
              <SettingRow
                label={t.settings.version}
                hasValue
                value={`1.0.0${updateService.getChannel() ? ` (${updateService.getChannel()})` : ''}`}
                chevron={false}
              />
            </View>
          </View>

          {/* Brand Footer */}
          <View style={styles.footerBrand}>
            <TilestreakLogo variant="lockup-stacked" size={38} isDark={colors.isDark} />
            <Text style={[styles.footerTagline, { color: colors.textSecondary }]}>
              Build habits one tile at a time
            </Text>
          </View>
        </ScrollView>

        {/* Rate Tilestreak Hero Modal */}
        <HeroModal
          visible={activeModal === 'rate'}
          onClose={() => setActiveModal(null)}
          heroColor="#FFB800"
          tagText="RATE TILESTREAK"
          icon={<StarIcon size={34} color="#FFFFFF" />}
          title="Rate Tilestreak"
          description="Enjoying Tilestreak? If you find the app helpful, leaving a 5-star review helps us grow and keep improving!"
          primaryButton={{
            text: 'Rate 5 Stars ⭐',
            onPress: handleRateSubmit,
          }}
          secondaryButton={{
            text: 'Remind Me Later',
            onPress: () => setActiveModal(null),
          }}>
          <View style={{ alignItems: 'center', gap: 10, marginVertical: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => {
                    hapticsService.light();
                    setSelectedStars(star);
                  }}
                  activeOpacity={0.7}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}>
                  <StarIcon
                    size={34}
                    color={star <= selectedStars ? '#FFB800' : colors.buttonBackground}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#FFB800' }}>
              {selectedStars === 5
                ? '5.0 • Loved it! ⭐⭐⭐⭐⭐'
                : selectedStars === 4
                  ? '4.0 • Great app! ⭐⭐⭐⭐'
                  : selectedStars === 3
                    ? '3.0 • Good ⭐⭐⭐'
                    : selectedStars === 2
                      ? '2.0 • Needs improvement'
                      : '1.0 • Not satisfied'}
            </Text>
          </View>
        </HeroModal>

        {/* Send Feedback Hero Modal */}
        <HeroModal
          visible={activeModal === 'feedback'}
          onClose={() => setActiveModal(null)}
          heroColor="#10B981"
          tagText="FEEDBACK"
          icon={<HeartIcon size={32} color="#FFFFFF" />}
          title="Send Feedback"
          primaryButton={{
            text: 'Send Email ✉️',
            onPress: handleSendEmail,
          }}
          secondaryButton={{
            text: 'Close',
            onPress: () => setActiveModal(null),
          }}>
          <TouchableOpacity
            style={{
              backgroundColor: colors.buttonBackground,
              paddingHorizontal: 16,
              paddingVertical: 12,
              borderRadius: 14,
              alignItems: 'center',
              marginTop: 4,
            }}
            onPress={handleSendEmail}
            activeOpacity={0.7}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#10B981' }}>
              feedback@tilestreak.app
            </Text>
          </TouchableOpacity>
        </HeroModal>

        {/* Privacy Policy & Terms Hero Modal */}
        <HeroModal
          visible={activeModal === 'privacy'}
          onClose={() => setActiveModal(null)}
          heroColor="#3B82F6"
          tagText="PRIVACY"
          icon={<ShieldIcon size={32} color="#FFFFFF" />}
          title="Private by Default"
          description="All habits and data stay on your device."
          primaryButton={{
            text: 'Got It',
            onPress: () => setActiveModal(null),
          }}
        />

        {/* Restore Purchases Hero Modal */}
        <HeroModal
          visible={activeModal === 'restore'}
          onClose={() => setActiveModal(null)}
          heroColor="#8B5CF6"
          tagText="PURCHASES"
          icon={<SparklesIcon size={32} color="#FFFFFF" />}
          title="Restore Purchases"
          primaryButton={{
            text: 'Restore Now',
            onPress: handleExecuteRestore,
          }}
          secondaryButton={{
            text: 'Cancel',
            onPress: () => setActiveModal(null),
          }}
        />

        {/* Restore Purchases Success Hero Modal */}
        <HeroModal
          visible={activeModal === 'restoredSuccess'}
          onClose={() => setActiveModal(null)}
          heroColor="#10B981"
          tagText="SUCCESS"
          icon={<CheckmarkIcon size={32} color="#FFFFFF" strokeWidth={2.4} />}
          title="Purchases Restored"
          primaryButton={{
            text: 'Done',
            onPress: () => setActiveModal(null),
          }}
        />

        {/* Live Updates Modal */}
        <HeroModal
          visible={activeModal === 'update'}
          onClose={() => setActiveModal(null)}
          heroColor="#3B82F6"
          tagText="EAS UPDATE"
          icon={<SparklesIcon size={32} color="#FFFFFF" />}
          title={updateStatus.title}
          description={updateStatus.description}
          primaryButton={
            updateStatus.canUpdate
              ? {
                  text: 'Install & Restart',
                  onPress: handleApplyUpdate,
                }
              : {
                  text: 'Close',
                  onPress: () => setActiveModal(null),
                }
          }
          secondaryButton={
            updateStatus.canUpdate
              ? {
                  text: 'Later',
                  onPress: () => setActiveModal(null),
                }
              : undefined
          }
        />

        {/* App Blocker Shield Modal */}
        <AppBlockerModal
          visible={isAppBlockerVisible}
          onClose={() => {
            setIsAppBlockerVisible(false);
            setBlockedAppsCount(appBlockerService.getBlockedAppIds().length);
          }}
        />

        {/* Permissions Diagnostics & Setup Modal */}
        <PermissionsSetupModal
          visible={showPermissionsModal}
          onClose={() => setShowPermissionsModal(false)}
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
  proActiveBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.35)',
  },
  proActiveBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4CAF50',
    letterSpacing: 0.5,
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
  footerBrand: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 36,
    paddingBottom: 20,
    gap: 8,
  },
  footerTagline: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
});
