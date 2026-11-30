import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  AppState,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, usePathname } from 'expo-router';
import {
  ActiveFocusSession,
  focusSessionService,
} from '../../../services/focusSessionService';
import { hapticsService } from '../../../services/haptics';
import { nativeAppBlocker } from '../../../services/nativeAppBlocker';
import { FlameIcon, LockIcon } from '../common/SvgIcons';

interface ShortsSideRunningClockProps {
  forceVisible?: boolean;
  onPressOverride?: () => void;
}

export function ShortsSideRunningClock({
  forceVisible = false,
  onPressOverride,
}: ShortsSideRunningClockProps) {
  const [session, setSession] = useState<ActiveFocusSession | null>(null);
  const [remainingMs, setRemainingMs] = useState<number>(25 * 60 * 1000);
  const [isExpanded, setIsExpanded] = useState(false);
  const [colonVisible, setColonVisible] = useState(true);
  const [isNativeActive, setIsNativeActive] = useState(false);

  // Smooth vertical dragging position (defaults to Y=60)
  const [panY] = useState(() => new Animated.Value(60));
  const [pulseAnim] = useState(() => new Animated.Value(1));

  // Draggable PanResponder
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 4,
        onPanResponderGrant: () => {
          panY.extractOffset();
        },
        onPanResponderMove: (_, gesture) => {
          panY.setValue(gesture.dy);
        },
        onPanResponderRelease: () => {
          panY.flattenOffset();
        },
      }),
    [panY]
  );

  // Check native blocker state continuously
  useEffect(() => {
    let mounted = true;
    const checkNative = () => {
      nativeAppBlocker
        .isLockdownActive()
        .then((active) => {
          if (mounted) setIsNativeActive(active);
        })
        .catch(() => {});
    };

    checkNative();
    const interval = setInterval(checkNative, 1500);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  // Subscribe and sync with active focus session
  useEffect(() => {
    let isMounted = true;

    const syncSession = (active: ActiveFocusSession | null) => {
      if (!isMounted) return;
      setSession(active);
      if (active && !active.isPaused) {
        setRemainingMs(Math.max(0, active.endsAt - Date.now()));
      }
    };

    // 1. Initial immediate query
    focusSessionService.getActiveSession().then((active) => {
      syncSession(active);
    });

    // 2. Active listener subscription
    const unsub = focusSessionService.subscribe((active) => {
      syncSession(active);
    });

    // 3. Periodic continuous sync (every 1 second)
    const syncInterval = setInterval(() => {
      focusSessionService.getActiveSession().then((active) => {
        syncSession(active);
      });
    }, 1000);

    // 4. AppState change (when returning from another app or phone home)
    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        focusSessionService.getActiveSession().then((active) => {
          syncSession(active);
        });
      }
    });

    return () => {
      isMounted = false;
      unsub();
      clearInterval(syncInterval);
      appSub.remove();
    };
  }, []);

  // Countdown timer & blinking colon ticker
  useEffect(() => {
    const interval = setInterval(() => {
      setColonVisible((prev) => !prev);
      if (session && !session.isPaused) {
        const left = Math.max(0, session.endsAt - Date.now());
        setRemainingMs(left);
        if (left <= 0) {
          // Finished
          setSession(null);
        }
      } else if (isNativeActive || forceVisible) {
        setRemainingMs((prev) => (prev > 1000 ? prev - 1000 : 25 * 60 * 1000));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [session, isNativeActive, forceVisible]);

  // Subtle pulsing glow for the active running clock
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  // Visibility determination: Show if session active, native lockdown active, or forced
  // Hide on full-screen focus session or blocked screen to avoid overlapping the primary clock UI
  const pathname = usePathname();
  const isFullscreenFocusOrBlocked = pathname === '/blocked' || pathname?.startsWith('/focus');
  const isSessionActive = Boolean(session) && !session?.isPaused;
  const isVisible = (forceVisible || isSessionActive || isNativeActive) && !isFullscreenFocusOrBlocked;

  if (!isVisible) return null;

  const totalSecs = Math.max(0, Math.floor(remainingMs / 1000));
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  const minsStr = String(mins).padStart(2, '0');
  const secsStr = String(secs).padStart(2, '0');

  const handlePillPress = () => {
    hapticsService.light();
    if (onPressOverride) {
      onPressOverride();
    } else {
      setIsExpanded((prev) => !prev);
    }
  };

  const handleReturnToFocus = () => {
    hapticsService.medium();
    setIsExpanded(false);
    if (session?.habitId) {
      router.push({
        pathname: '/focus/[id]',
        params: { id: session.habitId },
      });
    } else {
      router.push('/blocked');
    }
  };

  const handleEndSession = async () => {
    hapticsService.warning();
    setIsExpanded(false);
    await focusSessionService.quitSession();
  };

  return (
    <Animated.View
      pointerEvents="box-none"
      {...panResponder.panHandlers}
      style={[
        styles.floatingContainer,
        {
          transform: [{ translateY: panY }],
        },
      ]}>
      {/* Expanded Details Card */}
      {isExpanded && (
        <View style={styles.expandedCard}>
          <View style={styles.expandedHeader}>
            <View style={styles.expandedBadge}>
              <LockIcon size={12} color="#10B981" strokeWidth={2.4} />
              <Text style={styles.expandedBadgeText}>FOCUS RUNNING</Text>
            </View>
            <TouchableOpacity
              onPress={() => setIsExpanded(false)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.habitNameText} numberOfLines={1}>
            {session?.habitName || 'Habit Focus Session'}
          </Text>

          <Text style={styles.digitalClockExpanded}>
            {minsStr}
            <Text style={{ opacity: colonVisible ? 1 : 0.2 }}>:</Text>
            {secsStr}
          </Text>

          <Text style={styles.expandedSub}>Shield is actively protecting your streak</Text>

          <View style={styles.expandedActionsRow}>
            <TouchableOpacity
              style={styles.returnFocusBtn}
              onPress={handleReturnToFocus}
              activeOpacity={0.8}>
              <Text style={styles.returnFocusBtnText}>Return to Focus</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.endEarlyBtn}
              onPress={handleEndSession}
              activeOpacity={0.8}>
              <Text style={styles.endEarlyBtnText}>End</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Side Pill (Running Digital Clock) */}
      <Pressable
        onPress={handlePillPress}
        style={({ pressed }) => [
          styles.sidePill,
          pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        ]}>
        <Animated.View
          style={[styles.pillInner, { transform: [{ scale: pulseAnim }] }]}>
          {/* Flame Icon Circle */}
          <View style={styles.flameCircle}>
            <FlameIcon size={16} color="#FF5722" strokeWidth={2.4} />
          </View>

          {/* Running Clock Digits & Label */}
          <View style={styles.clockTextWrapper}>
            <Text style={styles.sideClockDigits}>
              {minsStr}
              <Text style={{ opacity: colonVisible ? 1 : 0.2 }}>:</Text>
              {secsStr}
            </Text>
            <Text style={styles.sideClockLabel} numberOfLines={1}>
              {session?.habitName ? session.habitName.toUpperCase() : 'FOCUS SHIELD'}
            </Text>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    right: 12,
    top: Platform.OS === 'ios' ? 60 : 44,
    zIndex: 9999999,
    alignItems: 'flex-end',
    elevation: 99999,
  },
  sidePill: {
    borderRadius: 32,
    backgroundColor: '#090D12',
    borderWidth: 2,
    borderColor: '#00E676',
    shadowColor: '#00E676',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 14,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  pillInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  flameCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2E1510',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockTextWrapper: {
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  sideClockDigits: {
    fontSize: 18,
    fontWeight: '700',
    color: '#00E676',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    letterSpacing: 0.5,
    lineHeight: 22,
  },
  sideClockLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 1.1,
    maxWidth: 120,
    marginTop: 1,
  },
  expandedCard: {
    width: 220,
    backgroundColor: '#12141A',
    borderRadius: 18,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: '#262933',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.55,
    shadowRadius: 12,
    elevation: 16,
  },
  expandedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  expandedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  expandedBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#10B981',
    letterSpacing: 0.5,
  },
  closeBtnText: {
    fontSize: 14,
    color: '#9CA3AF',
    fontWeight: '700',
  },
  habitNameText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F9FAFB',
    marginBottom: 4,
  },
  digitalClockExpanded: {
    fontSize: 32,
    fontWeight: '900',
    color: '#10B981',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    letterSpacing: 1,
    marginVertical: 4,
  },
  expandedSub: {
    fontSize: 11,
    color: '#9CA3AF',
    marginBottom: 12,
    lineHeight: 14,
  },
  expandedActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  returnFocusBtn: {
    flex: 1,
    backgroundColor: '#10B981',
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  returnFocusBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  endEarlyBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endEarlyBtnText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '700',
  },
});
