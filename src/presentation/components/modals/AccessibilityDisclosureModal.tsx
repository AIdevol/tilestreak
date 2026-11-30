import React, { useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ShieldIcon } from '../common/SvgIcons';
import { useThemeColors } from '../../theme/ThemeContext';
import { hapticsService } from '../../../services/haptics';
import { nativeAppBlocker } from '../../../services/nativeAppBlocker';
import { appBlockerService } from '../../../services/appBlockerService';

interface AccessibilityDisclosureModalProps {
  visible: boolean;
  onClose: () => void;
  onAllow?: () => void;
}

export function AccessibilityDisclosureModal({
  visible,
  onClose,
  onAllow,
}: AccessibilityDisclosureModalProps) {
  const colors = useThemeColors();
  const [showRestrictedHelp, setShowRestrictedHelp] = useState(false);

  if (Platform.OS !== 'android') {
    return null;
  }

  const handleAllow = async () => {
    hapticsService.success();
    await appBlockerService.markAccessibilityPrompted();
    onClose();
    if (onAllow) {
      onAllow();
    } else {
      await nativeAppBlocker.openAccessibilitySettings();
    }
  };

  const handleOpenAppDetails = async () => {
    hapticsService.light();
    await nativeAppBlocker.openAppDetailsSettings();
  };

  const handleOpenUsageAccess = async () => {
    hapticsService.light();
    await nativeAppBlocker.openUsageAccessSettings();
  };

  const handleDismiss = async () => {
    hapticsService.light();
    await appBlockerService.markAccessibilityPrompted();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleDismiss}>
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
            {/* Clean Icon */}
            <View style={[styles.iconCircle, { backgroundColor: '#10B98115' }]}>
              <ShieldIcon size={32} color="#10B981" strokeWidth={2.4} />
            </View>

            {/* Title & Subtitle */}
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Focus Shield
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Blocks selected distraction apps during active focus sessions to protect your habit streak.
            </Text>

            {/* Clean Disclosure / Trust Card */}
            <View
              style={[
                styles.detailsBox,
                {
                  backgroundColor: colors.buttonBackground,
                  borderColor: colors.borderSubtle,
                },
              ]}>
              <View style={styles.rowItem}>
                <Text style={styles.rowIcon}>🛡️</Text>
                <View style={styles.rowTextCol}>
                  <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
                    Redirects Distractions
                  </Text>
                  <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>
                    Detects when blocked apps are opened and returns you to your timer.
                  </Text>
                </View>
              </View>

              <View style={styles.rowDivider} />

              <View style={styles.rowItem}>
                <Text style={styles.rowIcon}>🔒</Text>
                <View style={styles.rowTextCol}>
                  <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
                    100% Private & On-Device
                  </Text>
                  <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>
                    Zero personal data, messages, or screen contents are read or collected.
                  </Text>
                </View>
              </View>

              <View style={styles.rowDivider} />

              <View style={styles.rowItem}>
                <Text style={styles.rowIcon}>⚡</Text>
                <View style={styles.rowTextCol}>
                  <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
                    Session Only
                  </Text>
                  <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>
                    Only active during focus sessions. Inactive the rest of the time.
                  </Text>
                </View>
              </View>
            </View>

            {/* Android 13+ Restricted Setting Clean Toggle */}
            <TouchableOpacity
              style={styles.restrictedToggle}
              onPress={() => {
                hapticsService.light();
                setShowRestrictedHelp(!showRestrictedHelp);
              }}
              activeOpacity={0.7}>
              <Text style={[styles.restrictedToggleText, { color: colors.textSecondary }]}>
                {showRestrictedHelp ? '▼ Hide Denied Access Help' : '▶ App was denied access? (Fix here)'}
              </Text>
            </TouchableOpacity>

            {showRestrictedHelp && (
              <View
                style={[
                  styles.restrictedCard,
                  {
                    backgroundColor: colors.cardBackground,
                    borderColor: '#F59E0B40',
                  },
                ]}>
                <Text style={[styles.restrictedBody, { color: colors.textSecondary }]}>
                  If Android grayed out Tilestreak or says &quot;Restricted setting&quot;:
                </Text>
                <Text style={[styles.restrictedStep, { color: colors.textPrimary }]}>
                  1. Tap <Text style={{ fontWeight: '700' }}>Open App Info</Text> below.
                </Text>
                <Text style={[styles.restrictedStep, { color: colors.textPrimary }]}>
                  2. Tap top-right <Text style={{ fontWeight: '700' }}>3 dots (⋮)</Text> ➔ <Text style={{ fontWeight: '700' }}>Allow restricted settings</Text>.
                </Text>
                <View style={styles.restrictedActionsRow}>
                  <TouchableOpacity
                    onPress={handleOpenAppDetails}
                    style={styles.openAppInfoBtn}
                    activeOpacity={0.7}>
                    <Text style={styles.openAppInfoBtnText}>
                      ⚙️ Open App Info (3 Dots) ➔
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleOpenUsageAccess}
                    style={[styles.openAppInfoBtn, { backgroundColor: '#3B82F620' }]}
                    activeOpacity={0.7}>
                    <Text style={[styles.openAppInfoBtnText, { color: '#3B82F6' }]}>
                      📊 Or Use Usage Access ➔
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Actions */}
            <View style={styles.actions}>
              <TouchableOpacity
                onPress={handleAllow}
                style={styles.primaryButton}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Open Android Accessibility Settings">
                <Text style={styles.primaryButtonText}>
                  Allow in Settings ➔
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleDismiss}
                style={styles.secondaryButton}
                activeOpacity={0.6}
                accessibilityRole="button"
                accessibilityLabel="Not now">
                <Text style={[styles.secondaryButtonText, { color: colors.textSecondary }]}>
                  Not now
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  scrollContent: {
    padding: 22,
    alignItems: 'center',
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
    paddingHorizontal: 6,
  },
  detailsBox: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 4,
  },
  rowIcon: {
    fontSize: 16,
    marginTop: 1,
  },
  rowTextCol: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  rowDesc: {
    fontSize: 11,
    lineHeight: 15,
  },
  rowDivider: {
    height: 1,
    backgroundColor: 'rgba(150, 150, 150, 0.12)',
    marginVertical: 8,
  },
  restrictedToggle: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  restrictedToggleText: {
    fontSize: 12,
    fontWeight: '500',
  },
  restrictedCard: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
    gap: 6,
  },
  restrictedBody: {
    fontSize: 11,
    lineHeight: 15,
  },
  restrictedStep: {
    fontSize: 11,
    lineHeight: 16,
  },
  restrictedActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  openAppInfoBtn: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F59E0B20',
  },
  openAppInfoBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#F59E0B',
  },
  actions: {
    width: '100%',
    gap: 8,
    marginTop: 4,
  },
  primaryButton: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryButton: {
    width: '100%',
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
