import React, { useEffect, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { BrandAppIcon } from '../components/common/BrandAppIcon';
import { ChevronLeftIcon, LockIcon } from '../components/common/SvgIcons';
import {
  ActiveFocusSession,
  focusSessionService,
} from '../../services/focusSessionService';
import { hapticsService } from '../../services/haptics';
import { useAppTheme } from '../theme/ThemeContext';

export function BlockedAppScreen() {
  const insets = useSafeAreaInsets();
  const { colors, sceneryTheme } = useAppTheme();
  const params = useLocalSearchParams<{
    app?: string;
    package?: string;
    habitId?: string;
  }>();

  const appName = params.app || 'YouTube';
  const lower = (appName + ' ' + (params.package || '')).toLowerCase();
  const appId = lower.includes('insta')
    ? 'instagram'
    : lower.includes('face') || lower.includes('katana') || lower.includes('orca')
    ? 'facebook'
    : lower.includes('twit') || lower.includes('x.android')
    ? 'twitter'
    : lower.includes('tik') || lower.includes('musical')
    ? 'tiktok'
    : lower.includes('you') || lower.includes('tube')
    ? 'youtube'
    : lower.includes('red')
    ? 'reddit'
    : lower.includes('snap')
    ? 'snapchat'
    : lower.includes('what')
    ? 'whatsapp'
    : lower.includes('link')
    ? 'linkedin'
    : lower.includes('net')
    ? 'netflix'
    : lower.includes('tele')
    ? 'telegram'
    : lower.includes('disc')
    ? 'discord'
    : lower.includes('pin')
    ? 'pinterest'
    : lower.includes('twitch')
    ? 'twitch'
    : 'youtube';

  const [activeSession, setActiveSession] = useState<ActiveFocusSession | null>(null);
  const [remainingMs, setRemainingMs] = useState<number>(25 * 60 * 1000);
  const [totalDurationMs, setTotalDurationMs] = useState<number>(25 * 60 * 1000);
  const [colonVisible, setColonVisible] = useState(true);

  // Sync with active focus session
  useEffect(() => {
    let isMounted = true;

    const applySession = (session: ActiveFocusSession | null) => {
      if (!isMounted) return;
      if (session) {
        setActiveSession(session);
        const total = (session.targetSeconds || 25 * 60) * 1000;
        setTotalDurationMs(total);
        if (!session.isPaused) {
          const left = Math.max(0, session.endsAt - Date.now());
          setRemainingMs(left);
        }
      } else {
        setActiveSession(null);
        setRemainingMs(0);
      }
    };

    focusSessionService.getActiveSession().then((session) => {
      applySession(session);
    });

    const unsub = focusSessionService.subscribe((session) => {
      applySession(session);
    });

    return () => {
      isMounted = false;
      unsub();
    };
  }, []);

  // Live running clock ticker
  useEffect(() => {
    const interval = setInterval(() => {
      setColonVisible((prev) => !prev);
      if (activeSession && !activeSession.isPaused) {
        const left = Math.max(0, activeSession.endsAt - Date.now());
        setRemainingMs(left);
      } else {
        setRemainingMs((prev) => (prev > 1000 ? prev - 1000 : totalDurationMs));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeSession, totalDurationMs]);

  // Compute MM:SS
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const minsStr = String(minutes).padStart(2, '0');
  const secsStr = String(seconds).padStart(2, '0');

  // Progress percentage
  const elapsedMs = Math.max(0, totalDurationMs - remainingMs);
  const progressPercent = Math.min(
    100,
    Math.max(2, Math.round((elapsedMs / totalDurationMs) * 100))
  );

  const handleReturnToFocus = () => {
    hapticsService.medium();
    if (activeSession?.habitId) {
      router.push({
        pathname: '/focus/[id]',
        params: { id: activeSession.habitId },
      });
    } else {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        {
          backgroundColor: sceneryTheme ? 'transparent' : '#090B0E',
        },
      ]}
      edges={['top', 'left', 'right', 'bottom']}>
      {/* Top Minimal Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: colors.buttonBackground }]}
          onPress={() => router.back()}
          accessibilityLabel="Back"
          activeOpacity={0.7}>
          <ChevronLeftIcon size={22} color={colors.textPrimary} strokeWidth={2} />
        </TouchableOpacity>

        <View style={[styles.badge, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle }]}>
          <View style={styles.greenDot} />
          <Text style={styles.badgeText}>FOCUS ACTIVE</Text>
        </View>

        <View style={{ width: 40 }} />
      </View>

      {/* Main Focused Content */}
      <View
        style={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, 24) + 16 },
        ]}>
        {/* Blocked App Info */}
        <View style={styles.appCard}>
          <View style={styles.iconWrapper}>
            <BrandAppIcon appId={appId} size={68} />
            <View style={styles.lockBadge}>
              <LockIcon size={14} color="#FFFFFF" strokeWidth={2.4} />
            </View>
          </View>

          <Text style={[styles.appTitle, { color: colors.textPrimary }]}>{appName} is Blocked</Text>
          <Text style={[styles.habitSubtitle, { color: colors.textSecondary }]}>
            Habit in progress:{' '}
            <Text style={styles.habitNameHighlight}>
              {activeSession?.habitName || 'Daily Focus'}
            </Text>
          </Text>
        </View>

        {/* Running Digital Clock */}
        <View
          style={[
            styles.clockCard,
            {
              backgroundColor: colors.cardBackground,
              borderColor: '#10B981',
            },
          ]}>
          <Text style={styles.clockLabel}>
            {remainingMs <= 0 && activeSession ? '🎉 SESSION COMPLETED' : 'REMAINING FOCUS TIME'}
          </Text>

          <View style={styles.clockFace}>
            <Text style={[styles.digitalDigits, remainingMs <= 0 && activeSession && { color: '#10B981' }]}>
              {minsStr}
              <Text style={{ opacity: colonVisible ? 1 : 0.2 }}>:</Text>
              {secsStr}
            </Text>
          </View>

          {/* Clean Progress Bar */}
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${progressPercent}%` },
                remainingMs <= 0 && activeSession && { backgroundColor: '#10B981' },
              ]}
            />
          </View>
        </View>

        {/* Clean Action Buttons */}
        <View style={styles.actionGroup}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleReturnToFocus}
            activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>Return to Focus</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.textBtn}
            onPress={() => router.replace('/')}
            activeOpacity={0.7}>
            <Text style={styles.textBtnText}>Back to Dashboard</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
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
    backgroundColor: '#141720',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#12151E',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1F2432',
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10B981',
    letterSpacing: 0.6,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  appCard: {
    alignItems: 'center',
    marginBottom: 28,
  },
  iconWrapper: {
    position: 'relative',
    marginBottom: 16,
  },
  lockBadge: {
    position: 'absolute',
    bottom: -3,
    right: -3,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#090B0E',
  },
  appTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 6,
    textAlign: 'center',
  },
  habitSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  habitNameHighlight: {
    color: '#10B981',
    fontWeight: '700',
  },
  clockCard: {
    width: '100%',
    backgroundColor: '#11141B',
    borderRadius: 20,
    paddingVertical: 22,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#10B981',
    marginBottom: 32,
  },
  clockLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#9CA3AF',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  clockFace: {
    marginBottom: 16,
  },
  digitalDigits: {
    fontSize: 54,
    fontWeight: '900',
    color: '#10B981',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    letterSpacing: 2,
  },
  progressTrack: {
    width: '100%',
    height: 6,
    backgroundColor: '#1B202C',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 3,
  },
  actionGroup: {
    width: '100%',
    gap: 12,
    alignItems: 'center',
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: '#10B981',
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  textBtn: {
    paddingVertical: 8,
  },
  textBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
});
