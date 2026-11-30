import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { container } from '../../../core/di/container';
import { Habit } from '../../../core/domain/models/habit.model';
import { getTodayISODate } from '../../../core/services/date.utils';
import { StreakCalculatorService } from '../../../core/services/streak-calculator.service';
import { hapticsService } from '../../../services/haptics';
import { rescheduleAll } from '../../../services/notifications';
import {
  ReminderAlertPayload,
  reminderAlertService,
} from '../../../services/reminderAlertService';
import { focusSessionService } from '../../../services/focusSessionService';
import { useStore } from '../../../store/useStore';
import {
  CheckmarkIcon,
  ClockIcon,
  CloseIcon,
  FlameIcon,
  PlayIcon,
  RenderHabitIcon,
} from '../common/SvgIcons';
import { useThemeColors } from '../../theme/ThemeContext';

export function ReminderAlertModal() {
  const colors = useThemeColors();
  const [payload, setPayload] = useState<ReminderAlertPayload | null>(null);
  const [habit, setHabit] = useState<Habit | null>(null);
  const [isCompletedToday, setIsCompletedToday] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.88));
  const [slideAnim] = useState(new Animated.Value(24));
  const [glowPulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    let isMounted = true;
    let pulseLoop: Animated.CompositeAnimation | null = null;

    const unsub = reminderAlertService.subscribe((p) => {
      if (!isMounted) return;
      setPayload(p);
      if (p) {
        hapticsService.medium();
        fadeAnim.setValue(0);
        scaleAnim.setValue(0.88);
        slideAnim.setValue(24);

        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 260,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 7,
            tension: 65,
            useNativeDriver: true,
          }),
          Animated.spring(slideAnim, {
            toValue: 0,
            friction: 8,
            tension: 70,
            useNativeDriver: true,
          }),
        ]).start();

        // Pulsing breathing animation for the background hero backdrop glow
        glowPulseAnim.setValue(1);
        pulseLoop = Animated.loop(
          Animated.sequence([
            Animated.timing(glowPulseAnim, {
              toValue: 1.14,
              duration: 2400,
              useNativeDriver: true,
            }),
            Animated.timing(glowPulseAnim, {
              toValue: 1.0,
              duration: 2400,
              useNativeDriver: true,
            }),
          ]),
        );
        pulseLoop.start();

        container.habitRepository
          .getHabitById(p.habitId)
          .then((h) => {
            if (!isMounted) return;
            if (h) {
              setHabit(h);
              const today = getTodayISODate();
              setIsCompletedToday(Boolean(h.completedDates?.[today]));
            } else if (p.habitName) {
              // Fallback mock habit for preview
              setHabit({
                id: p.habitId,
                name: p.habitName,
                color: p.habitColor || '#4CAF50',
                tintColor: 'rgba(76, 175, 80, 0.16)',
                icon: 'bell',
                frequency: { type: 'daily' },
                completedDates: {},
                reminders: [],
                isArchived: false,
                createdAt: new Date().toISOString(),
              } as Habit);
            }
          })
          .catch(() => {});
      } else {
        if (pulseLoop) pulseLoop.stop();
        setHabit(null);
        fadeAnim.setValue(0);
        scaleAnim.setValue(0.88);
        slideAnim.setValue(24);
      }
    });

    return () => {
      isMounted = false;
      if (pulseLoop) pulseLoop.stop();
      unsub();
    };
  }, [fadeAnim, scaleAnim, slideAnim, glowPulseAnim]);

  const streakStats = useMemo(() => {
    if (!habit) return { currentStreak: 0, isCompletedToday: false };
    return StreakCalculatorService.calculate(habit);
  }, [habit]);

  const handleStartFocus = useCallback(async () => {
    if (!habit) return;
    hapticsService.medium();
    reminderAlertService.dismiss();
    const durationMinutes = habit.focusConfig?.minutes || 25;
    try {
      await focusSessionService.startSession(
        habit.id,
        durationMinutes * 60,
        habit.name,
        true
      );
    } catch (e) {
      console.warn('Failed to auto-start focus session:', e);
    }
    router.push({
      pathname: '/focus/[id]',
      params: { id: habit.id },
    });
  }, [habit]);

  // Auto-start focus session if user tapped "Start Habit" from notification
  useEffect(() => {
    if (payload?.autoStart && habit) {
      handleStartFocus();
    }
  }, [payload?.autoStart, habit, handleStartFocus]);

  if (!payload || !habit) return null;

  const habitColor = habit.color || '#4CAF50';

  const handleClose = () => {
    hapticsService.light();
    reminderAlertService.dismiss();
  };

  const handleMarkDone = async () => {
    hapticsService.success();
    const today = getTodayISODate();
    try {
      await container.toggleHabitDayUseCase.execute(habit.id, today);
      useStore.getState().toggleCompletion(habit.id, today);
      setIsCompletedToday(true);
      rescheduleAll().catch(() => {});
    } catch (e) {
      console.warn('Failed to toggle completion from reminder alert:', e);
    }
    setTimeout(() => {
      reminderAlertService.dismiss();
    }, 600);
  };

  const handleSnooze = () => {
    hapticsService.light();
    reminderAlertService.dismiss();
    // Schedule a reminder in 10 minutes
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Notifications = require('expo-notifications');
      Notifications?.scheduleNotificationAsync({
        content: {
          title: `⏰ Snooze: ${habit.name}`,
          body: `Start your time is now for ${habit.name}!`,
          sound: true,
          data: {
            habitId: habit.id,
            habitName: habit.name,
            url: `tilestreak://reminder/${habit.id}`,
            type: 'reminder',
          },
          categoryIdentifier: 'habit',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 600, // 10 minutes
          channelId: 'reminders',
        },
      }).catch(() => {});
    } catch {}
  };

  return (
    <Modal
      transparent
      animationType="none"
      visible={Boolean(payload)}
      onRequestClose={handleClose}>
      <Animated.View
        style={[
          styles.backdrop,
          {
            backgroundColor: colors.isDark ? 'rgba(6, 7, 10, 0.82)' : 'rgba(15, 23, 42, 0.45)',
            opacity: fadeAnim,
          },
        ]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />

        {/* Background Hero Backdrop Effect (Ambient Radiant Halo) */}
        <View style={styles.heroBackdropEffectContainer} pointerEvents="none">
          <Animated.View
            style={[
              styles.heroGlowOuter,
              {
                backgroundColor: habitColor,
                transform: [{ scale: glowPulseAnim }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.heroGlowInner,
              {
                backgroundColor: habitColor,
                transform: [{ scale: glowPulseAnim }],
              },
            ]}
          />
        </View>

        {/* Pop Notification Screen Card */}
        <Animated.View
          style={[
            styles.cardContainer,
            {
              backgroundColor: colors.cardBackground,
              borderColor: `${habitColor}35`,
              shadowColor: habitColor,
              transform: [
                { scale: scaleAnim },
                { translateY: slideAnim },
              ],
            },
          ]}>
          {/* Top header row */}
          <View style={styles.topRow}>
            <View
              style={[
                styles.tagPill,
                { backgroundColor: `${habitColor}16`, borderColor: `${habitColor}30` },
              ]}>
              <View style={[styles.liveDot, { backgroundColor: habitColor }]} />
              <Text style={[styles.tagPillText, { color: habitColor }]}>
                {payload.reminderTime && payload.reminderTime !== 'Now'
                  ? `TIME TO START • ${payload.reminderTime}`
                  : 'TIME TO START HABIT'}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: colors.buttonBackground }]}
              onPress={handleClose}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityLabel="Close notification">
              <CloseIcon size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Hero Center Section */}
          <View style={styles.heroSection}>
            {/* Concentric glowing halo rings around hero icon */}
            <View
              style={[
                styles.heroHaloRing,
                {
                  backgroundColor: `${habitColor}12`,
                  borderColor: `${habitColor}28`,
                },
              ]}>
              <View
                style={[
                  styles.heroMidRing,
                  {
                    backgroundColor: `${habitColor}24`,
                  },
                ]}>
                <View
                  style={[
                    styles.heroCoreIcon,
                    {
                      backgroundColor: habitColor,
                      shadowColor: habitColor,
                    },
                  ]}>
                  <RenderHabitIcon
                    icon={habit.icon || 'star'}
                    size={34}
                    color="#FFFFFF"
                  />
                </View>
              </View>
            </View>

            <Text style={[styles.habitLabel, { color: colors.textSecondary }]}>
              START HABIT
            </Text>

            <Text style={[styles.habitName, { color: colors.textPrimary }]} numberOfLines={2}>
              {habit.name}
            </Text>

            <View style={styles.badgeRow}>
              <View style={[styles.streakBadge, { backgroundColor: colors.buttonBackground }]}>
                <FlameIcon size={14} color="#FF9800" />
                <Text style={styles.streakText}>
                  {streakStats.currentStreak}{' '}
                  {streakStats.currentStreak === 1 ? 'day streak' : 'days streak'}
                </Text>
              </View>

              <View style={[styles.streakBadge, { backgroundColor: colors.buttonBackground }]}>
                <ClockIcon size={13} color={colors.textSecondary} />
                <Text style={[styles.streakText, { color: colors.textSecondary }]}>
                  {habit.focusConfig?.minutes || 25}m session
                </Text>
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            {/* Primary Action: Start Habit */}
            <TouchableOpacity
              style={[
                styles.primaryButton,
                {
                  backgroundColor: habitColor,
                  shadowColor: habitColor,
                },
              ]}
              activeOpacity={0.85}
              onPress={handleStartFocus}
              accessibilityRole="button"
              accessibilityLabel={`Start habit ${habit.name}`}>
              <PlayIcon size={18} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={styles.primaryButtonText}>
                {habit.focusConfig?.enabled
                  ? `Start Habit (${habit.focusConfig.minutes || 25}m)`
                  : 'Start Habit (25m)'}
              </Text>
            </TouchableOpacity>

            {/* Mark Done Quick Action */}
            <TouchableOpacity
              style={[
                styles.doneButton,
                isCompletedToday
                  ? styles.doneButtonCompleted
                  : { backgroundColor: colors.buttonBackground, borderColor: colors.borderSubtle },
              ]}
              activeOpacity={0.8}
              onPress={handleMarkDone}
              accessibilityRole="button"
              accessibilityLabel="Mark habit done today">
              <CheckmarkIcon
                size={18}
                color={isCompletedToday ? '#FFFFFF' : '#10B981'}
                strokeWidth={2.4}
              />
              <Text
                style={[
                  styles.doneButtonText,
                  { color: isCompletedToday ? '#FFFFFF' : colors.textPrimary },
                ]}>
                {isCompletedToday ? 'Completed Today! 🔥' : 'Mark as Done'}
              </Text>
            </TouchableOpacity>

            {/* Snooze & Skip options */}
            <View style={styles.footerOptionsRow}>
              <TouchableOpacity
                style={styles.snoozeRow}
                onPress={handleSnooze}
                activeOpacity={0.7}>
                <Text style={[styles.snoozeText, { color: colors.textSecondary }]}>
                  ⏰ Snooze 10m
                </Text>
              </TouchableOpacity>

              <Text style={{ color: colors.borderSubtle, opacity: 0.6 }}>•</Text>

              <TouchableOpacity
                style={styles.snoozeRow}
                onPress={handleClose}
                activeOpacity={0.7}>
                <Text style={[styles.snoozeText, { color: colors.textSecondary }]}>
                  Skip for now
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 7, 10, 0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  heroBackdropEffectContainer: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroGlowOuter: {
    position: 'absolute',
    width: 360,
    height: 360,
    borderRadius: 180,
    opacity: 0.18,
  },
  heroGlowInner: {
    position: 'absolute',
    width: 230,
    height: 230,
    borderRadius: 115,
    opacity: 0.28,
  },
  cardContainer: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    borderWidth: 1.5,
    padding: 22,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.38,
    shadowRadius: 30,
    elevation: 20,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  tagPillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  heroHaloRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  heroMidRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroCoreIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  habitLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  habitName: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 10,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF9800',
  },
  actionsContainer: {
    gap: 10,
  },
  primaryButton: {
    flexDirection: 'row',
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  doneButton: {
    flexDirection: 'row',
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  doneButtonCompleted: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  doneButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  footerOptionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingTop: 4,
  },
  snoozeRow: {
    paddingVertical: 6,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snoozeText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
