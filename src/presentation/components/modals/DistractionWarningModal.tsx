import React from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ShieldIcon } from '../common/SvgIcons';
import { useThemeColors } from '../../theme/ThemeContext';
import { hapticsService } from '../../../services/haptics';

interface DistractionWarningModalProps {
  visible: boolean;
  awaySeconds: number;
  blockedAppNames: string[];
  onReturnToFocus: () => void;
  onForfeitSession: () => void;
}

export function DistractionWarningModal({
  visible,
  awaySeconds,
  blockedAppNames,
  onReturnToFocus,
  onForfeitSession,
}: DistractionWarningModalProps) {
  const colors = useThemeColors();

  const handleReturn = () => {
    hapticsService.success();
    onReturnToFocus();
  };

  const handleForfeit = () => {
    hapticsService.warning();
    onForfeitSession();
  };

  const appsText =
    blockedAppNames.length > 0
      ? blockedAppNames.slice(0, 3).join(', ') +
        (blockedAppNames.length > 3 ? ` +${blockedAppNames.length - 3} more` : '')
      : 'Instagram, Facebook & Twitter';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleReturn}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.cardBackground, borderColor: '#EF444455' },
          ]}>
          {/* Warning Icon Badge */}
          <View style={styles.iconCircle}>
            <ShieldIcon size={32} color="#EF4444" strokeWidth={2.4} />
          </View>

          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Distraction Intercepted!
          </Text>

          <Text style={[styles.desc, { color: colors.textSecondary }]}>
            You navigated away from Tilestreak for{' '}
            <Text style={{ color: '#EF4444', fontWeight: '700' }}>
              {awaySeconds}s
            </Text>
            .
          </Text>

          <View style={[styles.blockedBadge, { backgroundColor: 'rgba(239, 68, 68, 0.1)' }]}>
            <Text style={styles.blockedBadgeText}>
              🛡️ Blocked Apps: {appsText}
            </Text>
          </View>

          <Text style={[styles.subDesc, { color: colors.textSecondary }]}>
            Focus Lockdown is protecting your streak. Put down the distraction and return to your habit.
          </Text>

          {/* Action Buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={handleReturn}
              style={styles.returnBtn}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Return to Focus Session">
              <Text style={styles.returnBtnText}>Return to Focus (Protect Streak)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleForfeit}
              style={[styles.quitBtn, { borderColor: colors.borderSubtle }]}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Cancel Focus Session">
              <Text style={styles.quitBtnText}>Cancel Focus Session</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  desc: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
  },
  blockedBadge: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
    width: '100%',
    alignItems: 'center',
  },
  blockedBadgeText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  subDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  actions: {
    width: '100%',
    gap: 10,
  },
  returnBtn: {
    backgroundColor: '#10B981',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  returnBtnText: {
    color: '#0E0F12',
    fontSize: 15,
    fontWeight: '700',
  },
  quitBtn: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  quitBtnText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
});

