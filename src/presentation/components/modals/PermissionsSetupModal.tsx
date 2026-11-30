import React, { useCallback, useEffect, useState } from 'react';
import {
  AppState,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BellIcon,
  CheckmarkIcon,
  CloseIcon,
  EyeIcon,
  ShieldIcon,
  SparklesIcon,
} from '../common/SvgIcons';
import { useThemeColors } from '../../theme/ThemeContext';
import { hapticsService } from '../../../services/haptics';
import { nativeAppBlocker } from '../../../services/nativeAppBlocker';
import { ensurePermission } from '../../../services/notifications';

interface PermissionsSetupModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
}

export function PermissionsSetupModal({
  visible,
  onClose,
  title = 'Permissions & Access Check',
  subtitle = 'Tilestreak requires these permissions to shield distractions, run the timer over blocked apps, and send streak reminders.',
}: PermissionsSetupModalProps) {
  const colors = useThemeColors();

  const [isNotifGranted, setIsNotifGranted] = useState(false);
  const [isOverlayGranted, setIsOverlayGranted] = useState(false);
  const [isUsageGranted, setIsUsageGranted] = useState(false);
  const [isAccessibilityGranted, setIsAccessibilityGranted] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  const checkAllPermissions = useCallback(async () => {
    setIsChecking(true);
    try {
      // 1. Check Notifications
      if (Platform.OS !== 'web') {
        try {
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const Notifications = require('expo-notifications');
          const notif = await Notifications.getPermissionsAsync();
          setIsNotifGranted(notif.status === 'granted');
        } catch {
          setIsNotifGranted(false);
        }
      }

      // 2. Check Display Over Other Apps (Overlay)
      if (Platform.OS === 'android') {
        const overlay = await nativeAppBlocker.isOverlayPermissionGranted();
        setIsOverlayGranted(overlay);

        // 3. Check Usage Access
        const usage = await nativeAppBlocker.isUsageAccessGranted();
        setIsUsageGranted(usage);

        // 4. Check Accessibility Service
        const accessibility = await nativeAppBlocker.isAccessibilityServiceEnabled();
        setIsAccessibilityGranted(accessibility);
      } else {
        setIsOverlayGranted(true);
        setIsUsageGranted(true);
        setIsAccessibilityGranted(true);
      }
    } finally {
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    let timer: any;
    if (visible) {
      timer = setTimeout(() => {
        checkAllPermissions();
      }, 0);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [visible, checkAllPermissions]);

  // Auto-refresh when returning from Android System Settings
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && visible) {
        checkAllPermissions();
      }
    });
    return () => sub.remove();
  }, [visible, checkAllPermissions]);

  const handleRequestNotifications = async () => {
    hapticsService.light();
    await ensurePermission();
    await checkAllPermissions();
  };

  const handleRequestOverlay = async () => {
    hapticsService.light();
    await nativeAppBlocker.openOverlaySettings();
  };

  const handleRequestUsage = async () => {
    hapticsService.light();
    await nativeAppBlocker.openUsageAccessSettings();
  };

  const handleRequestAccessibility = async () => {
    hapticsService.light();
    await nativeAppBlocker.openAccessibilitySettings();
  };

  const allGranted =
    isNotifGranted &&
    (Platform.OS !== 'android' || (isOverlayGranted && isUsageGranted && isAccessibilityGranted));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.cardBackground,
              borderColor: colors.borderSubtle,
            },
          ]}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            bounces={false}
            contentContainerStyle={styles.scrollContent}>
            {/* Header Close Button */}
            <View style={styles.topBar}>
              <View style={{ width: 32 }} />
              <View
                style={[
                  styles.headerIconBubble,
                  { backgroundColor: allGranted ? '#10B98118' : '#3B82F618' },
                ]}>
                {allGranted ? (
                  <SparklesIcon size={26} color="#10B981" strokeWidth={2.2} />
                ) : (
                  <ShieldIcon size={26} color="#3B82F6" strokeWidth={2.2} />
                )}
              </View>
              <TouchableOpacity
                onPress={() => {
                  hapticsService.light();
                  onClose();
                }}
                style={[styles.closeBtn, { backgroundColor: colors.buttonBackground }]}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel="Close">
                <CloseIcon size={18} color={colors.textSecondary} strokeWidth={2.4} />
              </TouchableOpacity>
            </View>

            {/* Title & Subtitle */}
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {title}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {subtitle}
            </Text>

            {/* Status Summary Pill */}
            <View
              style={[
                styles.statusSummaryPill,
                {
                  backgroundColor: allGranted ? '#10B98118' : '#F59E0B18',
                  borderColor: allGranted ? '#10B98140' : '#F59E0B40',
                },
              ]}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: allGranted ? '#10B981' : '#F59E0B' },
                ]}
              />
              <Text
                style={[
                  styles.statusSummaryText,
                  { color: allGranted ? '#10B981' : '#F59E0B' },
                ]}>
                {isChecking
                  ? 'Checking system status...'
                  : allGranted
                  ? 'All Permissions Active & Applied ✓'
                  : 'Action Needed for Full Protection'}
              </Text>
            </View>

            {/* Permission Items List */}
            <View style={styles.itemsList}>
              {/* 1. Notifications Permission */}
              <View
                style={[
                  styles.itemCard,
                  {
                    backgroundColor: colors.buttonBackground,
                    borderColor: isNotifGranted ? '#10B98135' : colors.borderSubtle,
                  },
                ]}>
                <View
                  style={[
                    styles.itemIconBox,
                    { backgroundColor: isNotifGranted ? '#10B98118' : '#3B82F618' },
                  ]}>
                  <BellIcon
                    size={22}
                    color={isNotifGranted ? '#10B981' : '#3B82F6'}
                    strokeWidth={2}
                  />
                </View>
                <View style={styles.itemTextCol}>
                  <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                    Notifications
                  </Text>
                  <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>
                    Streak reminders, daily check-in & timer completion alerts
                  </Text>
                </View>
                {isNotifGranted ? (
                  <View style={styles.grantedBadge}>
                    <CheckmarkIcon size={14} color="#10B981" strokeWidth={3} />
                    <Text style={styles.grantedText}>Allowed</Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: '#3B82F6' }]}
                    onPress={handleRequestNotifications}
                    activeOpacity={0.8}>
                    <Text style={styles.actionBtnText}>Allow ➔</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* 2. Display Over Other Apps (Overlay) */}
              {Platform.OS === 'android' && (
                <View
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: colors.buttonBackground,
                      borderColor: isOverlayGranted ? '#10B98135' : colors.borderSubtle,
                    },
                  ]}>
                  <View
                    style={[
                      styles.itemIconBox,
                      { backgroundColor: isOverlayGranted ? '#10B98118' : '#F59E0B18' },
                    ]}>
                    <EyeIcon
                      size={22}
                      color={isOverlayGranted ? '#10B981' : '#F59E0B'}
                      strokeWidth={2}
                    />
                  </View>
                  <View style={styles.itemTextCol}>
                    <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                      Display Over Other Apps
                    </Text>
                    <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>
                      Shows running clock & shields distractions over YouTube
                    </Text>
                  </View>
                  {isOverlayGranted ? (
                    <View style={styles.grantedBadge}>
                      <CheckmarkIcon size={14} color="#10B981" strokeWidth={3} />
                      <Text style={styles.grantedText}>Allowed</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: '#F59E0B' }]}
                      onPress={handleRequestOverlay}
                      activeOpacity={0.8}>
                      <Text style={[styles.actionBtnText, { color: '#000000' }]}>
                        Grant ➔
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {/* 3. Usage Access (App Detection) */}
              {Platform.OS === 'android' && (
                <View
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: colors.buttonBackground,
                      borderColor: isUsageGranted ? '#10B98135' : colors.borderSubtle,
                    },
                  ]}>
                  <View
                    style={[
                      styles.itemIconBox,
                      { backgroundColor: isUsageGranted ? '#10B98118' : '#10B98118' },
                    ]}>
                    <ShieldIcon
                      size={22}
                      color={isUsageGranted ? '#10B981' : '#10B981'}
                      strokeWidth={2}
                    />
                  </View>
                  <View style={styles.itemTextCol}>
                    <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                      Usage Access
                    </Text>
                    <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>
                      Detects when blocked apps are launched without accessibility
                    </Text>
                  </View>
                  {isUsageGranted ? (
                    <View style={styles.grantedBadge}>
                      <CheckmarkIcon size={14} color="#10B981" strokeWidth={3} />
                      <Text style={styles.grantedText}>Allowed</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: '#10B981' }]}
                      onPress={handleRequestUsage}
                      activeOpacity={0.8}>
                      <Text style={styles.actionBtnText}>Grant ➔</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {/* 4. Accessibility Shield (Instant Interception) */}
              {Platform.OS === 'android' && (
                <View
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: colors.buttonBackground,
                      borderColor: isAccessibilityGranted ? '#10B98135' : colors.borderSubtle,
                    },
                  ]}>
                  <View
                    style={[
                      styles.itemIconBox,
                      { backgroundColor: isAccessibilityGranted ? '#10B98118' : '#8B5CF618' },
                    ]}>
                    <SparklesIcon
                      size={22}
                      color={isAccessibilityGranted ? '#10B981' : '#8B5CF6'}
                      strokeWidth={2}
                    />
                  </View>
                  <View style={styles.itemTextCol}>
                    <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                      Accessibility Shield
                    </Text>
                    <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>
                      Instantly closes distracting apps with zero delay
                    </Text>
                  </View>
                  {isAccessibilityGranted ? (
                    <View style={styles.grantedBadge}>
                      <CheckmarkIcon size={14} color="#10B981" strokeWidth={3} />
                      <Text style={styles.grantedText}>Allowed</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: '#8B5CF6' }]}
                      onPress={handleRequestAccessibility}
                      activeOpacity={0.8}>
                      <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>Grant ➔</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>

            {/* Bottom Done Button */}
            <TouchableOpacity
              style={[styles.doneButton, { backgroundColor: colors.fabBackground }]}
              onPress={() => {
                hapticsService.medium();
                onClose();
              }}
              activeOpacity={0.85}>
              <Text style={[styles.doneButtonText, { color: colors.fabIcon }]}>
                {allGranted ? 'Done ✓' : 'Continue'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 24,
    borderWidth: 1.2,
    overflow: 'hidden',
    maxHeight: '90%',
  },
  scrollContent: {
    padding: 22,
    alignItems: 'center',
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerIconBubble: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
    paddingHorizontal: 10,
  },
  statusSummaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 18,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusSummaryText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  itemsList: {
    width: '100%',
    gap: 12,
    marginBottom: 20,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  itemIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemTextCol: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  itemDesc: {
    fontSize: 11,
    lineHeight: 15,
  },
  grantedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#10B98118',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  grantedText: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '700',
  },
  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  doneButton: {
    width: '100%',
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButtonText: {
    fontSize: 15,
    fontWeight: '800',
  },
});
