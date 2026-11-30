
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Habit } from '../core/domain/models/habit.model';
import { DashboardEmptyState } from '../presentation/components/dashboard/DashboardEmptyState';
import { DashboardHeader } from '../presentation/components/dashboard/DashboardHeader';
import { FloatingActionButton } from '../presentation/components/dashboard/FloatingActionButton';
import { HabitCard } from '../presentation/components/dashboard/HabitCard';
import { HabitListItem } from '../presentation/components/dashboard/HabitListItem';
import { ItemErrorBoundary } from '../presentation/components/common/ItemErrorBoundary';
import { ReorderHabitsView } from '../presentation/components/dashboard/ReorderHabitsView';
import {
  ArchiveIcon,
  CalendarIcon,
  CardViewIcon,
  FlameIcon,
  ListViewIcon,
  PdfExportIcon,
  PencilIcon,
  RenderHabitIcon,
  ShieldIcon,
  TimerIcon,
  TrashIcon,
  WidgetIcon,
} from '../presentation/components/common/SvgIcons';
import {
  ActiveFocusSession,
  focusSessionService,
} from '../services/focusSessionService';
import { AddHabitModal } from '../presentation/components/modals/AddHabitModal';
import { HeroModal } from '../presentation/components/modals/HeroModal';
import { PermissionsSetupModal } from '../presentation/components/modals/PermissionsSetupModal';
import { useHabitsViewModel } from '../presentation/hooks/useHabitsViewModel';
import { ThemeColors } from '../presentation/theme/colors';
import { useAppTheme } from '../presentation/theme/ThemeContext';
import { useEntitlement } from '../store/useEntitlement';
import { useStore } from '../store/useStore';
import { hapticsService } from '../services/haptics';
import { exportHabitPdf } from '../services/pdfExportService';
import { StreakCalculatorService } from '../core/services/streak-calculator.service';
import { HabitWidgetService } from '../services/habitWidgetService';
import { nativeAppBlocker } from '../services/nativeAppBlocker';

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const ready = useStore((s) => s.ready);
  const onboarded = useStore((s) => s?.settings?.onboarded ?? true);

  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
  const horizontalScrollRef = useRef<any>(null);
  const [screenWidth, setScreenWidth] = useState(Dimensions.get('window').width);

  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [needsPermissions, setNeedsPermissions] = useState(false);

  // Active running focus session tracking on Dashboard
  const [activeFocusSession, setActiveFocusSession] = useState<ActiveFocusSession | null>(null);
  const [focusRemainingMs, setFocusRemainingMs] = useState<number>(0);

  useEffect(() => {
    let mounted = true;
    const sync = (session: ActiveFocusSession | null) => {
      if (!mounted) return;
      setActiveFocusSession(session);
      if (session && !session.isPaused) {
        setFocusRemainingMs(Math.max(0, session.endsAt - Date.now()));
      } else {
        setFocusRemainingMs(0);
      }
    };

    focusSessionService.getActiveSession().then(sync);
    const unsub = focusSessionService.subscribe(sync);

    const interval = setInterval(() => {
      focusSessionService.getActiveSession().then(sync);
    }, 1000);

    return () => {
      mounted = false;
      unsub();
      clearInterval(interval);
    };
  }, []);

  const totalFocusSecs = Math.max(0, Math.floor(focusRemainingMs / 1000));
  const focusMinutes = String(Math.floor(totalFocusSecs / 60)).padStart(2, '0');
  const focusSeconds = String(totalFocusSecs % 60).padStart(2, '0');

  const checkPermissionsStatus = useCallback(async () => {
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
      setNeedsPermissions(!overlay || !notifGranted);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      checkPermissionsStatus();
    }, 500);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        checkPermissionsStatus();
      }
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [checkPermissionsStatus]);

  const handleSwitchToCard = () => {
    hapticsService.light();
    setViewMode('card');
    horizontalScrollRef.current?.scrollTo({ x: 0, animated: true });
  };

  const handleSwitchToList = () => {
    hapticsService.light();
    setViewMode('list');
    horizontalScrollRef.current?.scrollTo({ x: screenWidth, animated: true });
  };

  const handleHorizontalScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const page = Math.round(offsetX / screenWidth);
    const newMode = page === 1 ? 'list' : 'card';
    if (newMode !== viewMode) {
      hapticsService.light();
      setViewMode(newMode);
    }
  };

  useEffect(() => {
    if (ready && !onboarded) {
      router.replace('/onboarding');
    }
  }, [ready, onboarded]);

  const {
    habits,
    isLoading,
    isReorderMode,
    setIsReorderMode,
    reorderHabits,
    toggleToday,
    toggleDate,
    createHabit,
    archiveHabit,
    deleteHabit,
    refreshData,
  } = useHabitsViewModel();

  const uniqueHabits: Habit[] = useMemo(() => {
    const seen = new Set<string>();
    return habits.filter((h): h is Habit => {
      if (!h || typeof h !== 'object' || typeof h.id !== 'string' || !h.id.trim()) return false;
      if (seen.has(h.id)) return false;
      seen.add(h.id);
      return true;
    });
  }, [habits]);

  useFocusEffect(
    useCallback(() => {
      refreshData();
      useStore.getState().refreshToday();
      HabitWidgetService.checkAndApplyPendingWidgetToggle(habits, async (habitId, date) => {
        await toggleDate(habitId, date);
      });
    }, [refreshData, habits, toggleDate])
  );

  const { canAddHabit } = useEntitlement(habits.length);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [actionHabit, setActionHabit] = useState<Habit | null>(null);
  const [deleteConfirmHabit, setDeleteConfirmHabit] = useState<Habit | null>(null);

  const handleExportHabitPdf = async (habit: Habit) => {
    hapticsService.light();
    try {
      await exportHabitPdf(habit);
    } catch (e) {
      console.error('Failed to export PDF:', e);
    }
  };

  const handleAddPress = () => {
    if (!canAddHabit) {
      router.push('/paywall');
    } else {
      setIsAddModalOpen(true);
    }
  };

  const handleCardLongPress = (habit: Habit) => {
    hapticsService.light();
    setActionHabit(habit);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <View style={[styles.screenContainer, { backgroundColor: colors.background }]}>
        {/* Reorder Mode View vs Normal Dashboard */}
        {isReorderMode ? (
          <ReorderHabitsView
            habits={habits}
            onDone={(ordered) => {
              reorderHabits(ordered);
              setIsReorderMode(false);
            }}
          />
        ) : (
          <>
            {/* Header */}
            <DashboardHeader
              onOpenArchive={() => router.push('/archive')}
              onOpenSettings={() => router.push('/settings')}
            />

            {/* Active Focus Session Banner on Dashboard */}
            {activeFocusSession && !activeFocusSession.isPaused && (
              <TouchableOpacity
                style={styles.activeFocusDashboardBanner}
                onPress={() => {
                  hapticsService.light();
                  router.push({
                    pathname: '/focus/[id]',
                    params: { id: activeFocusSession.habitId },
                  });
                }}
                activeOpacity={0.88}
                accessibilityRole="button"
                accessibilityLabel="Active Focus Timer Banner">
                <View style={styles.focusBannerLeft}>
                  <View style={styles.focusFlameBadge}>
                    <FlameIcon size={18} color="#FF5722" strokeWidth={2.4} />
                  </View>
                  <View style={styles.focusTextWrapper}>
                    <View style={styles.focusLiveRow}>
                      <View style={styles.focusGreenDot} />
                      <Text style={styles.focusLiveTag}>FOCUS TIMER RUNNING</Text>
                    </View>
                    <Text style={styles.focusHabitTitle} numberOfLines={1}>
                      {activeFocusSession.habitName}
                    </Text>
                  </View>
                </View>

                <View style={styles.focusBannerRight}>
                  <Text style={styles.focusClockDigits}>
                    {focusMinutes}:{focusSeconds}
                  </Text>
                  <Text style={styles.focusResumeHint}>Resume ➔</Text>
                </View>
              </TouchableOpacity>
            )}

            {/* Permissions Status Alert Banner (Android) */}
            {needsPermissions && Platform.OS === 'android' && (
              <TouchableOpacity
                style={styles.permissionAlertBanner}
                onPress={() => {
                  hapticsService.light();
                  setShowPermissionsModal(true);
                }}
                activeOpacity={0.82}
                accessibilityRole="button"
                accessibilityLabel="System Permissions Setup Banner">
                <View style={styles.permissionAlertIconBox}>
                  <ShieldIcon size={20} color="#F59E0B" strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.permissionAlertTitle}>System Permissions Needed</Text>
                  <Text style={styles.permissionAlertSub}>
                    Tap to check & enable Over-App shield & notifications
                  </Text>
                </View>
                <View style={styles.permissionAlertActionBadge}>
                  <Text style={styles.permissionAlertActionText}>Check ➔</Text>
                </View>
              </TouchableOpacity>
            )}

            {/* Content Area: Loading vs Empty State vs Habits List */}
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#4CAF50" />
              </View>
            ) : habits.length === 0 ? (
              <DashboardEmptyState onCreateHabit={handleAddPress} />
            ) : (
              <View
                style={styles.contentWrapper}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w > 0 && Math.abs(w - screenWidth) > 1) {
                    setScreenWidth(w);
                  }
                }}>
                {/* Horizontal Paging for Card & List View */}
                <ScrollView
                  ref={horizontalScrollRef}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={handleHorizontalScrollEnd}
                  scrollEventThrottle={16}
                  style={styles.horizontalScroll}>
                  {/* Page 1: Full Card View */}
                  <View style={{ width: screenWidth, flex: 1 }}>
                    <ScrollView
                      style={styles.scrollContainer}
                      contentContainerStyle={[
                        styles.scrollContent,
                        { paddingBottom: Math.max(insets.bottom + 84, 100) },
                      ]}
                      showsVerticalScrollIndicator={false}>
                      <View style={styles.cardsList}>
                        {uniqueHabits.map((habit) => (
                          <ItemErrorBoundary key={habit.id}>
                            <HabitCard
                              habit={habit}
                              onPress={(h) => router.push({ pathname: '/habit/[id]', params: { id: h.id } })}
                              onToggleToday={toggleToday}
                              onToggleDate={toggleDate}
                              onLongPress={() => handleCardLongPress(habit)}
                            />
                          </ItemErrorBoundary>
                        ))}
                      </View>
                    </ScrollView>
                  </View>

                  {/* Page 2: Compact List View */}
                  <View style={{ width: screenWidth, flex: 1 }}>
                    <ScrollView
                      style={styles.scrollContainer}
                      contentContainerStyle={[
                        styles.scrollContent,
                        { paddingBottom: Math.max(insets.bottom + 84, 100) },
                      ]}
                      showsVerticalScrollIndicator={false}>
                      <View style={styles.listContainer}>
                        {uniqueHabits.map((habit) => (
                          <ItemErrorBoundary key={habit.id}>
                            <HabitListItem
                              habit={habit}
                              onPress={(h) => router.push({ pathname: '/habit/[id]', params: { id: h.id } })}
                              onToggleToday={toggleToday}
                              onLongPress={() => handleCardLongPress(habit)}
                            />
                          </ItemErrorBoundary>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                </ScrollView>

                {/* Floating Center View Switcher (Only Icons) */}
                <View
                  style={[
                    styles.floatingSwitcher,
                    {
                      bottom: Math.max(insets.bottom + 16, 24),
                      backgroundColor: colors.cardBackground,
                      borderColor: colors.borderSubtle,
                    },
                  ]}>
                  {/* Card View Button */}
                  <TouchableOpacity
                    style={[
                      styles.switcherButton,
                      viewMode === 'card' && [
                        styles.switcherButtonActive,
                        { backgroundColor: colors.buttonHover },
                      ],
                    ]}
                    onPress={handleSwitchToCard}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Full card view"
                    accessibilityState={{ selected: viewMode === 'card' }}>
                    <CardViewIcon
                      size={19}
                      color={viewMode === 'card' ? (colors.isDark ? '#4CAF50' : '#10B981') : colors.textSecondary}
                      strokeWidth={viewMode === 'card' ? 2.2 : 1.8}
                    />
                  </TouchableOpacity>

                  {/* List View Button */}
                  <TouchableOpacity
                    style={[
                      styles.switcherButton,
                      viewMode === 'list' && [
                        styles.switcherButtonActive,
                        { backgroundColor: colors.buttonHover },
                      ],
                    ]}
                    onPress={handleSwitchToList}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="List view"
                    accessibilityState={{ selected: viewMode === 'list' }}>
                    <ListViewIcon
                      size={19}
                      color={viewMode === 'list' ? (colors.isDark ? '#4CAF50' : '#10B981') : colors.textSecondary}
                      strokeWidth={viewMode === 'list' ? 2.2 : 1.8}
                    />
                  </TouchableOpacity>
                </View>

                {/* Floating Action Button */}
                <FloatingActionButton onPress={handleAddPress} />
              </View>
            )}

            {/* Modals */}
            <AddHabitModal
              visible={isAddModalOpen}
              onClose={() => setIsAddModalOpen(false)}
              onSubmit={async (dto) => {
                if (!canAddHabit) {
                  setIsAddModalOpen(false);
                  router.push('/paywall');
                  return;
                }
                await createHabit(dto);
              }}
            />

            {/* Habit Quick Actions Hero Modal */}
            {actionHabit && (() => {
              const streak = StreakCalculatorService.calculate(actionHabit);

              return (
                <HeroModal
                  visible={Boolean(actionHabit)}
                  onClose={() => setActionHabit(null)}
                  heroColor={actionHabit.color}
                  tagText={`${streak.currentStreak} DAY STREAK`}
                  icon={<RenderHabitIcon icon={actionHabit.icon} size={30} color="#FFFFFF" />}
                  title={actionHabit.name}
                  secondaryButton={{
                    text: 'Close',
                    onPress: () => setActionHabit(null),
                  }}>
                  <View style={{ width: '100%', marginVertical: 6, alignItems: 'center' }}>
                    {/* Only 3 Prominent Circular Icon Buttons (No rectangular cards) */}
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-around',
                        alignItems: 'center',
                        width: '100%',
                        paddingVertical: 14,
                      }}>
                      {/* 1. Timer Icon Button */}
                      <TouchableOpacity
                        style={{ alignItems: 'center', gap: 8 }}
                        onPress={() => {
                          const id = actionHabit.id;
                          setActionHabit(null);
                          hapticsService.light();
                          router.push({ pathname: '/focus/[id]', params: { id } });
                        }}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel="Timer">
                        <View
                          style={{
                            width: 60,
                            height: 60,
                            borderRadius: 30,
                            backgroundColor: 'rgba(16, 185, 129, 0.14)',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                          <TimerIcon size={28} color="#10B981" strokeWidth={2} />
                        </View>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary }}>
                          Timer
                        </Text>
                      </TouchableOpacity>

                      {/* 2. Widget Icon Button */}
                      <TouchableOpacity
                        style={{ alignItems: 'center', gap: 8 }}
                        onPress={() => {
                          const target = actionHabit;
                          setActionHabit(null);
                          if (target) {
                            hapticsService.success();
                            HabitWidgetService.pinWidget(target);
                          }
                        }}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel="Widget">
                        <View
                          style={{
                            width: 60,
                            height: 60,
                            borderRadius: 30,
                            backgroundColor: 'rgba(59, 130, 246, 0.14)',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                          <WidgetIcon size={28} color="#3B82F6" strokeWidth={2} />
                        </View>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary }}>
                          Widget
                        </Text>
                      </TouchableOpacity>

                      {/* 3. Export PDF Icon Button */}
                      <TouchableOpacity
                        style={{ alignItems: 'center', gap: 8 }}
                        onPress={() => {
                          const target = actionHabit;
                          setActionHabit(null);
                          handleExportHabitPdf(target);
                        }}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel="Export PDF">
                        <View
                          style={{
                            width: 60,
                            height: 60,
                            borderRadius: 30,
                            backgroundColor: 'rgba(239, 68, 68, 0.14)',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                          <PdfExportIcon size={28} color="#EF4444" strokeWidth={2} />
                        </View>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary }}>
                          Export PDF
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Secondary minimal borderless utility icons */}
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'center',
                        gap: 20,
                        marginTop: 4,
                        paddingTop: 12,
                        borderTopWidth: 1,
                        borderTopColor: colors.borderSubtle,
                        width: '100%',
                      }}>
                      <TouchableOpacity
                        onPress={() => {
                          const id = actionHabit.id;
                          setActionHabit(null);
                          hapticsService.light();
                          router.push({ pathname: '/habit/[id]/calendar', params: { id } });
                        }}
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 21,
                          backgroundColor: colors.buttonBackground,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        accessibilityLabel="Calendar">
                        <CalendarIcon size={20} color="#F59E0B" />
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => {
                          const id = actionHabit.id;
                          setActionHabit(null);
                          hapticsService.light();
                          router.push({ pathname: '/habit/[id]', params: { id } });
                        }}
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 21,
                          backgroundColor: colors.buttonBackground,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        accessibilityLabel="Edit">
                        <PencilIcon size={20} color={colors.textPrimary} />
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => {
                          const id = actionHabit.id;
                          setActionHabit(null);
                          hapticsService.light();
                          archiveHabit(id);
                        }}
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 21,
                          backgroundColor: colors.buttonBackground,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        accessibilityLabel="Archive">
                        <ArchiveIcon size={20} color="#D97706" />
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => {
                          const target = actionHabit;
                          setActionHabit(null);
                          hapticsService.warning();
                          setDeleteConfirmHabit(target);
                        }}
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 21,
                          backgroundColor: 'rgba(239, 68, 68, 0.12)',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        accessibilityLabel="Delete">
                        <TrashIcon size={20} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </HeroModal>
              );
            })()}

            {/* Delete Habit Confirmation Hero Modal */}
            {deleteConfirmHabit && (
              <HeroModal
                visible={Boolean(deleteConfirmHabit)}
                onClose={() => setDeleteConfirmHabit(null)}
                heroColor="#EF4444"
                tagText="DELETE HABIT"
                icon={<TrashIcon size={32} color="#FFFFFF" strokeWidth={2} />}
                title={`Delete "${deleteConfirmHabit.name}"?`}
                description="All completions and notes will be permanently removed."
                primaryButton={{
                  text: 'Delete Habit',
                  variant: 'danger',
                  onPress: () => {
                    hapticsService.warning();
                    deleteHabit(deleteConfirmHabit.id);
                    setDeleteConfirmHabit(null);
                  },
                }}
                secondaryButton={{
                  text: 'Cancel',
                  onPress: () => setDeleteConfirmHabit(null),
                }}
              />
            )}
            {/* Permissions Setup & Diagnostics Modal */}
            <PermissionsSetupModal
              visible={showPermissionsModal}
              onClose={() => setShowPermissionsModal(false)}
            />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ThemeColors.background,
  },
  screenContainer: {
    flex: 1,
    backgroundColor: ThemeColors.background,
    position: 'relative',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 100, // extra padding so FAB never covers the last card
  },
  cardsList: {
    flexDirection: 'column',
    gap: 12,
  },
  listContainer: {
    flexDirection: 'column',
    gap: 8,
  },
  contentWrapper: {
    flex: 1,
    position: 'relative',
  },
  horizontalScroll: {
    flex: 1,
  },
  floatingSwitcher: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    padding: 3,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 90,
    gap: 3,
  },
  switcherButton: {
    width: 44,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switcherButtonActive: {
    borderRadius: 19,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionBanner: {
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  permissionBannerIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#10B98118',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionBannerTextCol: {
    flex: 1,
    gap: 1,
  },
  permissionBannerTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  permissionBannerDesc: {
    fontSize: 11,
    lineHeight: 14,
  },
  permissionBannerPill: {
    backgroundColor: '#10B981',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  permissionBannerPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  permissionAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
  },
  permissionAlertIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(245, 158, 11, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionAlertTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F9FAFB',
  },
  permissionAlertSub: {
    fontSize: 11,
    color: '#D1D5DB',
    lineHeight: 15,
  },
  permissionAlertActionBadge: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  permissionAlertActionText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#000000',
  },
  activeFocusDashboardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#090D12',
    borderWidth: 1.8,
    borderColor: '#00E676',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    shadowColor: '#00E676',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
  focusBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  focusFlameBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2E1510',
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusTextWrapper: {
    flex: 1,
    gap: 2,
  },
  focusLiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  focusGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00E676',
  },
  focusLiveTag: {
    fontSize: 9,
    fontWeight: '800',
    color: '#00E676',
    letterSpacing: 0.8,
  },
  focusHabitTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  focusBannerRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2,
    marginLeft: 8,
  },
  focusClockDigits: {
    fontSize: 18,
    fontWeight: '800',
    color: '#00E676',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    letterSpacing: 0.5,
  },
  focusResumeHint: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
  },
});
