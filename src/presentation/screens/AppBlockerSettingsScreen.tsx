import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Animated,
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  BellIcon,
  ChevronLeftIcon,
  EyeIcon,
  ShieldIcon,
  SparklesIcon,
  TrashIcon,
} from '../components/common/SvgIcons';
import { useThemeColors } from '../theme/ThemeContext';
import { hapticsService } from '../../services/haptics';
import {
  appBlockerService,
  BlockableApp,
} from '../../services/appBlockerService';
import { nativeAppBlocker } from '../../services/nativeAppBlocker';
import { ensurePermission } from '../../services/notifications';
import { BrandAppIcon } from '../components/common/BrandAppIcon';
import { PermissionsSetupModal } from '../components/modals/PermissionsSetupModal';

export function AppBlockerSettingsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  const [isMasterEnabled, setIsMasterEnabled] = useState<boolean>(() =>
    appBlockerService.isMasterEnabled()
  );
  const [allApps, setAllApps] = useState<BlockableApp[]>(() =>
    appBlockerService.getAllApps()
  );
  const [blockedIds, setBlockedIds] = useState<string[]>(() =>
    appBlockerService.getBlockedAppIds()
  );
  const [customAppName, setCustomAppName] = useState('');
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [isOverlayGranted, setIsOverlayGranted] = useState(true);
  const [isUsageGranted, setIsUsageGranted] = useState(true);
  const [isNotificationsGranted, setIsNotificationsGranted] = useState(true);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);

  const checkPermissions = useCallback(async () => {
    if (Platform.OS === 'android') {
      const overlay = await nativeAppBlocker.isOverlayPermissionGranted();
      const usage = await nativeAppBlocker.isUsageAccessGranted();
      setIsOverlayGranted(overlay);
      setIsUsageGranted(usage);
    }
    if (Platform.OS !== 'web') {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const Notifications = require('expo-notifications');
        const notif = await Notifications.getPermissionsAsync();
        setIsNotificationsGranted(notif.status === 'granted');
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      checkPermissions();
    }, 0);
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

  const handleRequestOverlay = async () => {
    hapticsService.light();
    await nativeAppBlocker.openOverlaySettings();
  };

  const handleRequestNotifications = async () => {
    hapticsService.light();
    await ensurePermission();
    await checkPermissions();
  };

  // Animated switch knob for Master Blocker switch
  const [masterKnobAnim] = useState(
    new Animated.Value(isMasterEnabled ? 23 : 3)
  );

  useEffect(() => {
    Animated.timing(masterKnobAnim, {
      toValue: isMasterEnabled ? 23 : 3,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [masterKnobAnim, isMasterEnabled]);

  // Subscribe to service updates
  useEffect(() => {
    const unsub = appBlockerService.subscribe(() => {
      setIsMasterEnabled(appBlockerService.isMasterEnabled());
      setAllApps(appBlockerService.getAllApps());
      setBlockedIds(appBlockerService.getBlockedAppIds());
    });
    return unsub;
  }, []);

  const handleToggleMaster = async () => {
    hapticsService.light();
    if (!isMasterEnabled && Platform.OS === 'android') {
      const overlay = await nativeAppBlocker.isOverlayPermissionGranted();
      if (!overlay) {
        Alert.alert(
          'Display Over Other Apps',
          'Tilestreak needs "Display over other apps" permission to show the running clock and shield over YouTube and other apps.',
          [
            {
              text: 'Later',
              style: 'cancel',
              onPress: async () => {
                const next = await appBlockerService.toggleMasterEnabled();
                setIsMasterEnabled(next);
              },
            },
            {
              text: 'Enable Now',
              isPreferred: true,
              onPress: async () => {
                await nativeAppBlocker.openOverlaySettings();
                const next = await appBlockerService.toggleMasterEnabled();
                setIsMasterEnabled(next);
              },
            },
          ]
        );
        return;
      }
    }
    const next = await appBlockerService.toggleMasterEnabled();
    setIsMasterEnabled(next);
  };

  const handleToggleApp = async (id: string) => {
    hapticsService.light();
    await appBlockerService.toggleApp(id);
  };

  const handleSelectDefaults = async () => {
    hapticsService.light();
    await appBlockerService.setBlockedApps(['instagram', 'facebook', 'twitter', 'youtube']);
    if (!isMasterEnabled) {
      await appBlockerService.setMasterEnabled(true);
    }
  };

  const handleSelectAll = async () => {
    hapticsService.light();
    await appBlockerService.setBlockedApps(allApps.map((a) => a.id));
    if (!isMasterEnabled) {
      await appBlockerService.setMasterEnabled(true);
    }
  };

  const handleClearAll = async () => {
    hapticsService.light();
    await appBlockerService.setBlockedApps([]);
  };

  const handleAddCustomApp = async () => {
    if (!customAppName.trim()) return;
    hapticsService.success();
    await appBlockerService.addCustomApp(customAppName.trim());
    setCustomAppName('');
    setIsAddingCustom(false);
  };

  const handleRemoveCustomApp = async (id: string) => {
    hapticsService.light();
    await appBlockerService.removeCustomApp(id);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: colors.buttonBackground }]}
            onPress={() => router.back()}
            accessibilityLabel="Back to Settings"
            activeOpacity={0.7}>
            <ChevronLeftIcon size={22} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            App Blocker Shield
          </Text>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: colors.buttonBackground }]}
            onPress={() => {
              hapticsService.light();
              setShowPermissionsModal(true);
            }}
            accessibilityLabel="Check Permissions"
            activeOpacity={0.7}>
            <ShieldIcon size={20} color={isOverlayGranted && isNotificationsGranted ? '#10B981' : '#F59E0B'} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) + 20 },
          ]}>
          {/* Display Over Other Apps Permission Banner (Android) */}
          {Platform.OS === 'android' && !isOverlayGranted && (
            <View style={styles.overlayBannerCard}>
              <View style={styles.overlayIconBubble}>
                <EyeIcon size={22} color="#F59E0B" strokeWidth={2.2} />
              </View>
              <View style={styles.bannerTextContainer}>
                <Text style={styles.bannerTitle}>Display Over Other Apps</Text>
                <Text style={styles.bannerSubtitle}>
                  Required to show the running clock & block distractions over YouTube and selected apps.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.grantOverlayBtn}
                onPress={handleRequestOverlay}
                activeOpacity={0.82}
                accessibilityRole="button"
                accessibilityLabel="Grant Display Over Other Apps Permission">
                <Text style={styles.grantOverlayBtnText}>Grant ➔</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Usage Access Permission Banner (Android) */}
          {Platform.OS === 'android' && !isUsageGranted && (
            <View style={styles.overlayBannerCard}>
              <View style={[styles.overlayIconBubble, { backgroundColor: 'rgba(99, 102, 241, 0.15)' }]}>
                <ShieldIcon size={22} color="#6366F1" strokeWidth={2.2} />
              </View>
              <View style={styles.bannerTextContainer}>
                <Text style={styles.bannerTitle}>Usage Access Needed</Text>
                <Text style={styles.bannerSubtitle}>
                  Required to detect when YouTube or blocked apps open during your focus timer.
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.grantOverlayBtn, { backgroundColor: '#6366F1' }]}
                onPress={() => nativeAppBlocker.openUsageAccessSettings()}
                activeOpacity={0.82}
                accessibilityRole="button"
                accessibilityLabel="Grant Usage Access Permission">
                <Text style={styles.grantOverlayBtnText}>Grant ➔</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Notifications Permission Banner */}
          {Platform.OS !== 'web' && !isNotificationsGranted && (
            <View style={styles.notifBannerCard}>
              <View style={styles.notifIconBubble}>
                <BellIcon size={22} color="#3B82F6" strokeWidth={2.2} />
              </View>
              <View style={styles.bannerTextContainer}>
                <Text style={styles.bannerTitle}>Notifications Access</Text>
                <Text style={styles.bannerSubtitle}>
                  Required to send focus timer completion alerts and habit reminders.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.grantNotifBtn}
                onPress={handleRequestNotifications}
                activeOpacity={0.82}
                accessibilityRole="button"
                accessibilityLabel="Enable Notifications Access">
                <Text style={styles.grantNotifBtnText}>Enable ➔</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Master Toggle Card */}
          <View
            style={[
              styles.cardGroup,
              { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
            ]}>
            <Pressable
              style={styles.row}
              onPress={handleToggleMaster}
              accessibilityRole="switch"
              accessibilityState={{ checked: isMasterEnabled }}
              accessibilityLabel="Focus App Blocker master switch">
              <View style={[styles.iconBubble, { backgroundColor: isMasterEnabled ? '#10B98120' : colors.buttonBackground }]}>
                <ShieldIcon
                  size={22}
                  color={isMasterEnabled ? '#10B981' : colors.textSecondary}
                  strokeWidth={2.4}
                />
              </View>
              <View style={styles.textContainer}>
                <Text style={[styles.title, { color: colors.textPrimary }]}>
                  Focus App Blocker
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  {isMasterEnabled
                    ? `${blockedIds.length} apps shielded during focus`
                    : 'Disabled — full app access'}
                </Text>
              </View>

              {/* Master Switch Knob */}
              <View
                style={[
                  styles.switchTrack,
                  { backgroundColor: isMasterEnabled ? '#4CAF50' : colors.buttonBackground },
                ]}>
                <Animated.View style={[styles.switchThumb, { left: masterKnobAnim }]} />
              </View>
            </Pressable>
          </View>

          {/* Preview Blocked App Screen & Clock */}
          <TouchableOpacity
            style={[
              styles.previewBannerCard,
              { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
            ]}
            onPress={() => {
              hapticsService.light();
              router.push({
                pathname: '/blocked',
                params: { app: 'YouTube', package: 'com.google.android.youtube' },
              });
            }}
            activeOpacity={0.7}>
            <BrandAppIcon appId="youtube" size={26} />
            <Text style={[styles.previewBannerTitle, { color: colors.textPrimary }]}>
              Preview Blocked Screen & Clock
            </Text>
            <Text style={{ fontSize: 13, color: colors.textSecondary }}>→</Text>
          </TouchableOpacity>

          {/* Quick Action Pills */}
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              APPS TO BLOCK
            </Text>
            <View style={styles.quickPillsRow}>
              <TouchableOpacity
                onPress={handleSelectDefaults}
                style={[styles.quickPill, { backgroundColor: colors.buttonBackground }]}>
                <Text style={[styles.quickPillText, { color: colors.textPrimary }]}>
                  🎯 Defaults
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSelectAll}
                style={[styles.quickPill, { backgroundColor: colors.buttonBackground }]}>
                <Text style={[styles.quickPillText, { color: colors.textSecondary }]}>
                  All
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleClearAll}
                style={[styles.quickPill, { backgroundColor: colors.buttonBackground }]}>
                <Text style={[styles.quickPillText, { color: colors.textSecondary }]}>
                  Clear
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* List of Apps with Individual Toggle Switches */}
          <View
            style={[
              styles.cardGroup,
              { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
            ]}>
            {allApps.map((app, index) => {
              const isChecked = blockedIds.includes(app.id) && isMasterEnabled;
              const isCustom = app.category === 'custom';
              const isLast = index === allApps.length - 1;

              return (
                <Pressable
                  key={app.id}
                  style={[
                    styles.appRow,
                    !isLast && { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
                    isChecked && { backgroundColor: `${app.color}08` },
                  ]}
                  onPress={() => handleToggleApp(app.id)}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: isChecked }}
                  accessibilityLabel={`Block ${app.name}`}>
                  {/* Proper App Icon: Real installed device icon OR official Brand SVG */}
                  <BrandAppIcon
                    appId={app.id}
                    name={app.name}
                    size={40}
                    installedIconUri={app.installedIconUri}
                    fallbackEmoji={app.icon}
                    fallbackColor={app.color}
                  />

                  {/* App Name and Category */}
                  <View style={styles.appInfoBox}>
                    <View style={styles.appTitleRow}>
                      <Text style={[styles.appName, { color: colors.textPrimary }]}>
                        {app.name}
                      </Text>
                      {app.isDefault && (
                        <View style={styles.defaultBadge}>
                          <Text style={styles.defaultBadgeText}>DEFAULT</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.appCategory, { color: colors.textSecondary }]}>
                      {app.category.toUpperCase()}
                    </Text>
                  </View>

                  {/* Custom App Delete Button */}
                  {isCustom && (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        handleRemoveCustomApp(app.id);
                      }}
                      style={styles.trashBtn}
                      accessibilityLabel={`Delete ${app.name}`}>
                      <TrashIcon size={16} color="#EF4444" />
                    </TouchableOpacity>
                  )}

                  {/* Switch Toggle */}
                  <View
                    style={[
                      styles.switchTrack,
                      { backgroundColor: isChecked ? '#4CAF50' : colors.buttonBackground },
                    ]}>
                    <View
                      style={[
                        styles.switchThumb,
                        { left: isChecked ? 23 : 3 },
                      ]}
                    />
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Add Custom App Section */}
          <View style={styles.customSection}>
            {isAddingCustom ? (
              <View
                style={[
                  styles.customInputCard,
                  { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
                ]}>
                <TextInput
                  value={customAppName}
                  onChangeText={setCustomAppName}
                  placeholder="e.g. Candy Crush or package name"
                  placeholderTextColor={colors.textSecondary}
                  style={[styles.customInput, { color: colors.textPrimary }]}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={handleAddCustomApp}
                />
                <View style={styles.customInputActions}>
                  <TouchableOpacity
                    onPress={() => setIsAddingCustom(false)}
                    style={[styles.cancelBtn, { backgroundColor: colors.buttonBackground }]}>
                    <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '600' }}>
                      Cancel
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleAddCustomApp}
                    style={[styles.addConfirmBtn, { backgroundColor: '#10B981' }]}>
                    <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>
                      Add App
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => setIsAddingCustom(true)}
                style={[
                  styles.addCustomButton,
                  { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
                ]}
                activeOpacity={0.8}>
                <SparklesIcon size={18} color="#3B82F6" />
                <Text style={[styles.addCustomButtonText, { color: '#3B82F6' }]}>
                  + Add Custom App to Shield
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <PermissionsSetupModal
        visible={showPermissionsModal}
        onClose={() => setShowPermissionsModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingHorizontal: 16,
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  cardGroup: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
  },
  iconBubble: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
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
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  quickPillsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  quickPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  quickPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  appIconBubble: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appIconEmoji: {
    fontSize: 20,
  },
  appInfoBox: {
    flex: 1,
    gap: 2,
  },
  appTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  appName: {
    fontSize: 15,
    fontWeight: '600',
  },
  defaultBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#10B98120',
  },
  defaultBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#10B981',
    letterSpacing: 0.4,
  },
  appCategory: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  trashBtn: {
    padding: 8,
  },
  customSection: {
    marginTop: 4,
  },
  addCustomButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  addCustomButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  customInputCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  customInput: {
    fontSize: 15,
    paddingVertical: 6,
  },
  customInputActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addConfirmBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  previewBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
  },
  previewBannerTitle: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  permCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
  },
  permIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F59E0B18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permTextCol: {
    flex: 1,
    gap: 2,
  },
  permTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  permDesc: {
    fontSize: 11,
    lineHeight: 14,
  },
  permBadge: {
    backgroundColor: '#F59E0B',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  permBadgeText: {
    color: '#000000',
    fontSize: 12,
    fontWeight: '700',
  },
  overlayBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: 'rgba(245, 158, 11, 0.45)',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
  },
  overlayIconBubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(245, 158, 11, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: 'rgba(59, 130, 246, 0.45)',
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
  },
  notifIconBubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(59, 130, 246, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTextContainer: {
    flex: 1,
    gap: 2,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  bannerSubtitle: {
    fontSize: 11,
    lineHeight: 15,
    color: '#D1D5DB',
  },
  grantOverlayBtn: {
    backgroundColor: '#F59E0B',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  grantOverlayBtnText: {
    color: '#000000',
    fontSize: 12,
    fontWeight: '800',
  },
  grantNotifBtn: {
    backgroundColor: '#3B82F6',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  grantNotifBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});

