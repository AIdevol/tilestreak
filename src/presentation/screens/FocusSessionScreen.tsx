import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { container } from '../../core/di/container';
import { Habit } from '../../core/domain/models/habit.model';
import { StreakCalculatorService } from '../../core/services/streak-calculator.service';
import {
  AMBIENT_TRACKS,
  audioService,
} from '../../services/audioService';
import {
  ActiveFocusSession,
  focusSessionService,
} from '../../services/focusSessionService';
import { hapticsService } from '../../services/haptics';
import {
  CheckmarkIcon,
  ChevronLeftIcon,
  FlameIcon,
  PlayIcon,
  RenderHabitIcon,
  ShieldIcon,
  VolumeIcon,
  VolumeXIcon,
} from '../components/common/SvgIcons';
import { appBlockerService } from '../../services/appBlockerService';
import { nativeAppBlocker } from '../../services/nativeAppBlocker';
import { ensurePermission } from '../../services/notifications';
import { HeroModal } from '../components/modals/HeroModal';
import { useSettingsViewModel } from '../hooks/useSettingsViewModel';
import { useThemeColors } from '../theme/ThemeContext';

interface FocusSessionScreenProps {
  habitId: string;
  autoStart?: boolean;
}

const PRESET_MINUTES = [10, 15, 25, 45, 60];

export function FocusSessionScreen({ habitId, autoStart = false }: FocusSessionScreenProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { settings } = useSettingsViewModel();

  const [habit, setHabit] = useState<Habit | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeSession, setActiveSession] = useState<ActiveFocusSession | null>(null);

  // Duration in minutes
  const [selectedMinutes, setSelectedMinutes] = useState<number>(25);

  // Ambient soundscape
  const [selectedTrackId, setSelectedTrackId] = useState<string>('lofi');
  const [isMusicActive, setIsMusicActive] = useState<boolean>(true);

  // Shield enabled state
  const [isShieldEnabled, setIsShieldEnabled] = useState<boolean>(() =>
    appBlockerService.isMasterEnabled()
  );

  // Running countdown milliseconds
  const [remainingMs, setRemainingMs] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [earnedStreak, setEarnedStreak] = useState<number>(0);

  // Exit confirmation modal
  const [isExitModalVisible, setIsExitModalVisible] = useState(false);

  // Paywall check
  useEffect(() => {
    if (!isLoading && !settings.isPro) {
      router.replace('/paywall');
    }
  }, [isLoading, settings.isPro]);

  // Load habit
  useEffect(() => {
    let isMounted = true;
    container.habitRepository
      .getHabitById(habitId)
      .then((found) => {
        if (!isMounted) return;
        if (found) {
          setHabit(found);
          if (found.focusConfig?.minutes) {
            setSelectedMinutes(found.focusConfig.minutes);
          }
        }
        setIsLoading(false);
      })
      .catch((e) => {
        console.error('Failed to load habit for focus:', e);
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [habitId]);

  // Sync with active focus session
  useEffect(() => {
    const unsub = focusSessionService.subscribe((session) => {
      if (session && session.habitId === habitId) {
        if (!session.isPaused && session.endsAt <= Date.now()) {
          setActiveSession(null);
          setRemainingMs(0);
          return;
        }
        setActiveSession(session);
        if (session.isPaused && session.remainingMsWhenPaused !== undefined) {
          setRemainingMs(session.remainingMsWhenPaused);
        } else {
          setRemainingMs(Math.max(0, session.endsAt - Date.now()));
        }
      } else {
        setActiveSession(null);
      }
    });
    return unsub;
  }, [habitId]);

  // Stop ambient sound on screen leave
  useEffect(() => {
    return () => {
      audioService.stopAmbientTrack().catch(() => {});
    };
  }, []);

  // Streak calculation
  const currentStreak = useMemo(() => {
    if (!habit) return 0;
    return StreakCalculatorService.calculate(habit).currentStreak;
  }, [habit]);

  // Session completed handler
  const handleSessionFinished = useCallback(async () => {
    hapticsService.success();
    audioService.stopAmbientTrack().catch(() => {});
    audioService.playVictorySound().catch(() => {});
    await focusSessionService.finishSession();
    setEarnedStreak(currentStreak + 1);
    setIsCompleted(true);
  }, [currentStreak]);

  // Timer interval ticker
  useEffect(() => {
    if (!activeSession || activeSession.isPaused || isCompleted) return;

    const interval = setInterval(() => {
      const left = Math.max(0, activeSession.endsAt - Date.now());
      setRemainingMs(left);
      if (left <= 0) {
        clearInterval(interval);
        handleSessionFinished();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeSession, isCompleted, handleSessionFinished]);

  // Start Session
  const handleStartSession = useCallback(async () => {
    if (!habit) return;
    hapticsService.medium();

    // Proactively request notification permission on Android/iOS
    ensurePermission().catch(() => {});

    // Proactively check Android permissions for blocking (Overlay + Usage Access)
    if (Platform.OS === 'android' && appBlockerService.isMasterEnabled()) {
      try {
        const overlay = await nativeAppBlocker.isOverlayPermissionGranted();
        const usage = await nativeAppBlocker.isUsageAccessGranted();

        if (!overlay || !usage) {
          Alert.alert(
            'Permissions Needed to Block YouTube',
            `To block YouTube and distraction apps while this timer runs, Tilestreak needs:${
              !usage ? '\n• Usage Access (to detect when YouTube opens)' : ''
            }${!overlay ? '\n• Display Over Other Apps (to pop up the blocked screen)' : ''}`,
            [
              { text: 'Start Timer Anyway', style: 'cancel' },
              {
                text: !usage ? 'Enable Usage Access' : 'Enable Overlay',
                onPress: async () => {
                  if (!usage) {
                    await nativeAppBlocker.openUsageAccessSettings();
                  } else {
                    await nativeAppBlocker.openOverlaySettings();
                  }
                },
              },
            ]
          );
        }
      } catch {
        // ignore
      }
    }

    if (isMusicActive && selectedTrackId !== 'silent') {
      audioService.playAmbientTrack(selectedTrackId).catch(() => {});
    }

    const totalSeconds = selectedMinutes * 60;
    const session = await focusSessionService.startSession(
      habit.id,
      totalSeconds,
      habit.name,
      true
    );
    setActiveSession(session);
    setRemainingMs(totalSeconds * 1000);
  }, [habit, isMusicActive, selectedTrackId, selectedMinutes]);

  // Auto-start session if opened via "▶ Start Timer" button from the home screen widget
  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (autoStart && habit && !activeSession && !isLoading && !autoStartedRef.current) {
      autoStartedRef.current = true;
      handleStartSession();
    }
  }, [autoStart, habit, activeSession, isLoading, handleStartSession]);

  // Toggle Pause / Resume
  const handleTogglePause = async () => {
    if (!activeSession) return;
    hapticsService.light();

    if (activeSession.isPaused) {
      if (isMusicActive && selectedTrackId !== 'silent') {
        audioService.playAmbientTrack(selectedTrackId).catch(() => {});
      }
      const resumed = await focusSessionService.resumeSession();
      setActiveSession(resumed);
    } else {
      audioService.stopAmbientTrack().catch(() => {});
      const paused = await focusSessionService.pauseSession();
      setActiveSession(paused);
    }
  };

  // Toggle Soundscape Mute
  const handleToggleSound = () => {
    hapticsService.light();
    if (isMusicActive) {
      audioService.stopAmbientTrack().catch(() => {});
      setIsMusicActive(false);
    } else {
      setIsMusicActive(true);
      if (selectedTrackId !== 'silent') {
        audioService.playAmbientTrack(selectedTrackId).catch(() => {});
      }
    }
  };

  // Cancel / Exit Session
  const handleConfirmExit = async () => {
    hapticsService.warning();
    audioService.stopAmbientTrack().catch(() => {});
    await focusSessionService.quitSession();
    setIsExitModalVisible(false);
    router.back();
  };

  // Formatting MM:SS
  const totalSecs = Math.max(0, Math.floor(remainingMs / 1000));
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  // Circular progress calculations
  const totalSessionSeconds = (activeSession?.targetSeconds || selectedMinutes * 60);
  const elapsedSeconds = Math.max(0, totalSessionSeconds - totalSecs);
  const progressRatio = totalSessionSeconds > 0 ? elapsedSeconds / totalSessionSeconds : 0;

  const circleSize = 250;
  const strokeWidth = 10;
  const radius = (circleSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  if (isLoading || !habit) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <View style={styles.centerContainer}>
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading Focus...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const habitColor = habit.color || '#10B981';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        {/* Top Minimal Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={[styles.circleBtn, { backgroundColor: colors.buttonBackground }]}
            onPress={() => {
              if (activeSession && !isCompleted) {
                setIsExitModalVisible(true);
              } else {
                audioService.stopAmbientTrack().catch(() => {});
                router.back();
              }
            }}
            accessibilityLabel="Close Focus">
            <ChevronLeftIcon size={22} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>

          <View style={[styles.habitPill, { backgroundColor: colors.buttonBackground }]}>
            <RenderHabitIcon icon={habit.icon} size={16} color={habitColor} />
            <Text style={[styles.habitPillName, { color: colors.textPrimary }]} numberOfLines={1}>
              {habit.name}
            </Text>
          </View>

          {activeSession && !isCompleted ? (
            <TouchableOpacity
              onPress={() => {
                hapticsService.light();
                router.replace('/');
              }}
              style={styles.minimizeBtn}
              accessibilityLabel="Minimize to Dashboard">
              <Text style={styles.minimizeBtnText}>▼ Minimize</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.streakBadge}>
              <FlameIcon size={14} color="#FF9800" strokeWidth={2.4} />
              <Text style={styles.streakBadgeText}>{currentStreak}d</Text>
            </View>
          )}
        </View>

        {/* ======================================================== */}
        {/* STATE 1: CELEBRATION / COMPLETED                         */}
        {/* ======================================================== */}
        {isCompleted ? (
          <View style={styles.completedContainer}>
            <View
              style={[
                styles.completedIconCircle,
                { backgroundColor: `${habitColor}20`, borderColor: habitColor },
              ]}>
              <CheckmarkIcon size={48} color={habitColor} strokeWidth={3} />
            </View>

            <Text style={[styles.completedTitle, { color: colors.textPrimary }]}>
              Session Complete! 🎯
            </Text>
            <Text style={[styles.completedSub, { color: colors.textSecondary }]}>
              Your tile for <Text style={{ color: habitColor, fontWeight: '700' }}>{habit.name}</Text> is filled!
            </Text>

            <View style={[styles.completedCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle }]}>
              <View style={styles.completedRow}>
                <Text style={[styles.completedLabel, { color: colors.textSecondary }]}>Tile Status</Text>
                <Text style={[styles.completedVal, { color: '#10B981' }]}>✓ Earned Today</Text>
              </View>
              <View style={[styles.completedDivider, { backgroundColor: colors.borderSubtle }]} />
              <View style={styles.completedRow}>
                <Text style={[styles.completedLabel, { color: colors.textSecondary }]}>Protected Streak</Text>
                <Text style={[styles.completedVal, { color: '#FF9800' }]}>🔥 {earnedStreak} days</Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => router.back()}
              activeOpacity={0.85}
              style={[
                styles.primaryCTA,
                {
                  backgroundColor: habitColor,
                  shadowColor: habitColor,
                },
              ]}>
              <Text style={styles.primaryCTAText}>Back to Dashboard</Text>
            </TouchableOpacity>
          </View>
        ) : !activeSession ? (
          /* ======================================================== */
          /* STATE 2: CLEAR PRE-SESSION SETUP VIEW                   */
          /* ======================================================== */
          <ScrollView
            style={styles.setupScroll}
            contentContainerStyle={styles.setupContent}
            showsVerticalScrollIndicator={false}>
            {/* Center Habit Focus Banner */}
            <View style={styles.centerHero}>
              <View
                style={[
                  styles.heroIconBubble,
                  { backgroundColor: `${habitColor}18` },
                ]}>
                <RenderHabitIcon icon={habit.icon} size={36} color={habitColor} />
              </View>
              <Text style={[styles.heroHabitTitle, { color: colors.textPrimary }]}>
                {habit.name}
              </Text>
              <Text style={[styles.heroHabitSub, { color: colors.textSecondary }]}>
                Dedicated uninterrupted focus time
              </Text>
            </View>

            {/* Duration Display & Adjuster */}
            <View
              style={[
                styles.timeSelectorCard,
                { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
              ]}>
              <View style={styles.timeDisplayRow}>
                <TouchableOpacity
                  style={[styles.stepBtn, { backgroundColor: colors.buttonBackground }]}
                  onPress={() => {
                    hapticsService.light();
                    setSelectedMinutes((m) => Math.max(5, m - 5));
                  }}>
                  <Text style={[styles.stepBtnText, { color: colors.textPrimary }]}>-5m</Text>
                </TouchableOpacity>

                <View style={styles.timeNumberBox}>
                  <Text style={[styles.timeDigits, { color: habitColor }]}>
                    {selectedMinutes}
                  </Text>
                  <Text style={[styles.timeUnitLabel, { color: colors.textSecondary }]}>
                    MINUTES
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.stepBtn, { backgroundColor: colors.buttonBackground }]}
                  onPress={() => {
                    hapticsService.light();
                    setSelectedMinutes((m) => Math.min(180, m + 5));
                  }}>
                  <Text style={[styles.stepBtnText, { color: colors.textPrimary }]}>+5m</Text>
                </TouchableOpacity>
              </View>

              {/* Preset Chips */}
              <View style={styles.presetRow}>
                {PRESET_MINUTES.map((mins) => {
                  const isSelected = selectedMinutes === mins;
                  return (
                    <TouchableOpacity
                      key={mins}
                      onPress={() => {
                        hapticsService.light();
                        setSelectedMinutes(mins);
                      }}
                      style={[
                        styles.presetChip,
                        {
                          backgroundColor: isSelected
                            ? `${habitColor}22`
                            : colors.buttonBackground,
                          borderColor: isSelected ? habitColor : colors.borderSubtle,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.presetChipText,
                          {
                            color: isSelected ? habitColor : colors.textSecondary,
                            fontWeight: isSelected ? '800' : '600',
                          },
                        ]}>
                        {mins}m
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Quick Option 1: Distraction Shield */}
            <Pressable
              onPress={() => {
                hapticsService.light();
                setIsShieldEnabled((prev) => !prev);
              }}
              style={[
                styles.optionRowCard,
                { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
              ]}>
              <View style={[styles.optionIconBubble, { backgroundColor: isShieldEnabled ? '#10B98118' : colors.buttonBackground }]}>
                <ShieldIcon
                  size={20}
                  color={isShieldEnabled ? '#10B981' : colors.textSecondary}
                  strokeWidth={2.2}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.optionTitle, { color: colors.textPrimary }]}>
                  Distraction Shield
                </Text>
                <Text style={[styles.optionSub, { color: colors.textSecondary }]}>
                  {isShieldEnabled ? 'YouTube, Instagram & feeds blocked' : 'App blocking off'}
                </Text>
              </View>
              <View
                style={[
                  styles.toggleCircle,
                  {
                    backgroundColor: isShieldEnabled ? '#10B981' : 'transparent',
                    borderColor: isShieldEnabled ? '#10B981' : colors.borderInactive,
                  },
                ]}>
                {isShieldEnabled && <CheckmarkIcon size={12} color="#FFFFFF" strokeWidth={3} />}
              </View>
            </Pressable>

            {/* Quick Option 2: Soundscapes */}
            <View
              style={[
                styles.soundscapeCard,
                { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
              ]}>
              <View style={styles.soundscapeHeader}>
                <Text style={[styles.optionTitle, { color: colors.textPrimary }]}>
                  Ambient Audio
                </Text>
                <TouchableOpacity
                  onPress={handleToggleSound}
                  style={styles.soundMuteBtn}>
                  {isMusicActive && selectedTrackId !== 'silent' ? (
                    <VolumeIcon size={18} color={habitColor} />
                  ) : (
                    <VolumeXIcon size={18} color={colors.textSecondary} />
                  )}
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.soundChipsRow}>
                {AMBIENT_TRACKS.slice(0, 5).map((track) => {
                  const isSelected = isMusicActive && selectedTrackId === track.id;
                  return (
                    <TouchableOpacity
                      key={track.id}
                      onPress={() => {
                        hapticsService.light();
                        setSelectedTrackId(track.id);
                        setIsMusicActive(true);
                      }}
                      style={[
                        styles.soundChip,
                        {
                          backgroundColor: isSelected
                            ? `${habitColor}20`
                            : colors.buttonBackground,
                          borderColor: isSelected ? habitColor : colors.borderSubtle,
                        },
                      ]}>
                      <Text style={{ fontSize: 13 }}>{track.emoji}</Text>
                      <Text
                        style={[
                          styles.soundChipText,
                          {
                            color: isSelected ? habitColor : colors.textSecondary,
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}>
                        {track.name.split(' ')[0]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Big Start Focus CTA */}
            <TouchableOpacity
              onPress={handleStartSession}
              activeOpacity={0.85}
              style={[styles.primaryCTA, { backgroundColor: habitColor }]}>
              <PlayIcon size={20} color="#FFFFFF" />
              <Text style={styles.primaryCTAText}>Start Focus Session</Text>
            </TouchableOpacity>
          </ScrollView>
        ) : (
          /* ======================================================== */
          /* STATE 3: PURE ZEN ACTIVE RUNNING VIEW                    */
          /* ======================================================== */
          <View style={styles.activeRunningContainer}>
            {/* Center Circular Countdown Ring */}
            <View style={styles.circleCenterWrapper}>
              <Svg width={circleSize} height={circleSize}>
                <Defs>
                  <LinearGradient id="focusGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0%" stopColor={habitColor} />
                    <Stop offset="100%" stopColor="#10B981" />
                  </LinearGradient>
                </Defs>

                {/* Background Ring */}
                <Circle
                  cx={circleSize / 2}
                  cy={circleSize / 2}
                  r={radius}
                  stroke="#1B1E28"
                  strokeWidth={strokeWidth}
                  fill="none"
                />

                {/* Progress Ring */}
                <Circle
                  cx={circleSize / 2}
                  cy={circleSize / 2}
                  r={radius}
                  stroke="url(#focusGrad)"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="none"
                  transform={`rotate(-90 ${circleSize / 2} ${circleSize / 2})`}
                />
              </Svg>

              {/* Inner Countdown Numbers */}
              <View style={styles.innerCircleContent}>
                <Text style={[styles.activeTimeDigits, { color: habitColor }]}>
                  {formattedTime}
                </Text>
                <View style={[styles.zenBadge, { backgroundColor: `${habitColor}18` }]}>
                  <Text style={[styles.zenBadgeText, { color: habitColor }]}>
                    {activeSession.isPaused ? 'PAUSED' : 'DEEP FOCUS'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Shield Status Pill */}
            {isShieldEnabled && (
              <View style={styles.runningShieldPill}>
                <ShieldIcon size={14} color="#10B981" strokeWidth={2.4} />
                <Text style={styles.runningShieldText}>Distraction Shield Active</Text>
              </View>
            )}

            {/* Clean Controls */}
            <View style={styles.runningControlsRow}>
              {/* Pause / Resume Button */}
              <TouchableOpacity
                onPress={handleTogglePause}
                style={[
                  styles.pauseResumeBtn,
                  { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
                ]}
                activeOpacity={0.8}>
                <Text style={[styles.pauseResumeBtnText, { color: colors.textPrimary }]}>
                  {activeSession.isPaused ? '▶ Resume' : '⏸ Pause'}
                </Text>
              </TouchableOpacity>

              {/* Finish Early / Complete */}
              <TouchableOpacity
                onPress={handleSessionFinished}
                style={[styles.finishEarlyBtn, { backgroundColor: habitColor }]}
                activeOpacity={0.8}>
                <Text style={styles.finishEarlyBtnText}>Complete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Exit Confirmation Modal */}
        <HeroModal
          visible={isExitModalVisible}
          onClose={() => setIsExitModalVisible(false)}
          heroColor="#10B981"
          tagText="FOCUS RUNNING"
          icon={<ShieldIcon size={32} color="#FFFFFF" strokeWidth={2} />}
          title="Session in Progress"
          description="Keep the timer running with the floating clock on your dashboard, or end this session now."
          primaryButton={{
            text: 'Minimize to Dashboard',
            onPress: () => {
              hapticsService.light();
              setIsExitModalVisible(false);
              router.replace('/');
            },
          }}
          secondaryButton={{
            text: 'End Session Early',
            onPress: handleConfirmExit,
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
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 15,
  },
  topBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minimizeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1,
    borderColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  minimizeBtnText: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '800',
  },
  habitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    maxWidth: 200,
  },
  habitPillName: {
    fontSize: 14,
    fontWeight: '700',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FF980018',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  streakBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FF9800',
  },

  /* Setup Screen */
  setupScroll: {
    flex: 1,
  },
  setupContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  centerHero: {
    alignItems: 'center',
    marginBottom: 20,
  },
  heroIconBubble: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heroHabitTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  heroHabitSub: {
    fontSize: 13,
  },
  timeSelectorCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
  },
  timeDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 18,
  },
  stepBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  stepBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  timeNumberBox: {
    alignItems: 'center',
  },
  timeDigits: {
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: -1,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  timeUnitLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  presetChipText: {
    fontSize: 13,
  },
  optionRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
    gap: 12,
  },
  optionIconBubble: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  optionSub: {
    fontSize: 12,
  },
  toggleCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundscapeCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  soundscapeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  soundMuteBtn: {
    padding: 4,
  },
  soundChipsRow: {
    gap: 8,
  },
  soundChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  soundChipText: {
    fontSize: 12,
  },
  primaryCTA: {
    width: '100%',
    height: 54,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 5,
  },
  primaryCTAText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  /* Active Running Screen */
  activeRunningContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  circleCenterWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  innerCircleContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTimeDigits: {
    fontSize: 50,
    fontWeight: '900',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    letterSpacing: -1,
    marginBottom: 6,
  },
  zenBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
  },
  zenBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  runningShieldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#10B98118',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#10B98135',
    marginBottom: 36,
  },
  runningShieldText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10B981',
  },
  runningControlsRow: {
    flexDirection: 'row',
    gap: 14,
    width: '100%',
    paddingHorizontal: 10,
  },
  pauseResumeBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pauseResumeBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  finishEarlyBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishEarlyBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },

  /* Completed Screen */
  completedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  completedIconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    marginBottom: 20,
  },
  completedTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  completedSub: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  completedCard: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 28,
  },
  completedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  completedLabel: {
    fontSize: 14,
  },
  completedVal: {
    fontSize: 14,
    fontWeight: '700',
  },
  completedDivider: {
    height: 1,
    marginVertical: 4,
  },
});
