import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Habit } from '../../../core/domain/models/habit.model';
import { StreakCalculatorService } from '../../../core/services/streak-calculator.service';
import { useStore } from '../../../store/useStore';
import { useThemeColors } from '../../theme/ThemeContext';
import { IconButton } from '../common/IconButton';
import { CheckmarkIcon, ClockIcon, FlameIcon, RenderHabitIcon } from '../common/SvgIcons';

export interface HabitListItemProps {
  habit: Habit;
  onToggleToday: (habitId: string) => void;
  onPress?: (habit: Habit) => void;
  onLongPress?: (habit: Habit) => void;
}

export function HabitListItem({
  habit,
  onToggleToday,
  onPress,
  onLongPress,
}: HabitListItemProps) {
  const colors = useThemeColors();
  const isPro = useStore((s) => s?.settings?.pro ?? false);

  if (!habit || !habit.id) {
    return null;
  }

  const streakInfo = (() => {
    try {
      return StreakCalculatorService.calculate(habit);
    } catch {
      return {
        currentStreak: 0,
        streakUnit: 'day' as const,
        streakLabel: '0 day streak',
        isCompletedToday: false,
      };
    }
  })();

  const isDoneToday = Boolean(streakInfo.isCompletedToday);
  const habitColor = typeof habit.color === 'string' && habit.color ? habit.color : '#4CAF50';
  const habitTintColor =
    typeof habit.tintColor === 'string' && habit.tintColor
      ? habit.tintColor
      : 'rgba(76, 175, 80, 0.15)';
  const habitIcon = habit.icon || 'book';
  const habitName = typeof habit.name === 'string' ? habit.name : 'Untitled Habit';

  return (
    <Pressable
      onPress={() => onPress?.(habit)}
      onLongPress={() => onLongPress?.(habit)}
      delayLongPress={350}
      style={({ pressed }) => [
        styles.container,
        {
          backgroundColor: colors.cardBackground,
        },
        pressed && { opacity: 0.88 },
      ]}>
      {/* Icon Badge */}
      <View style={[styles.iconBadge, { backgroundColor: habitTintColor }]}>
        <RenderHabitIcon icon={habitIcon} size={20} color={habitColor} />
      </View>

      {/* Title & Streak Info */}
      <View style={styles.textContainer}>
        <Text style={[styles.habitName, { color: colors.textPrimary }]} numberOfLines={1}>
          {habitName}
        </Text>
        <View style={styles.subtitleRow}>
          <FlameIcon size={13} color="#FF9800" />
          <Text style={[styles.streakText, { color: colors.textSecondary }]}>
            {streakInfo.streakLabel || '0 day streak'}
          </Text>
          {streakInfo.progressLabel ? (
            <Text style={[styles.progressText, { color: colors.textSecondary }]}>
              • {streakInfo.progressLabel}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Focus Button (if enabled) */}
      {habit.focusConfig?.enabled && typeof habit.focusConfig?.minutes === 'number' ? (
        <Pressable
          onPress={(e) => {
            e?.stopPropagation?.();
            if (!isPro) {
              router.push('/paywall');
              return;
            }
            router.push({
              pathname: '/focus/[id]',
              params: { id: habit.id },
            });
          }}
          accessibilityRole="button"
          accessibilityLabel={`Start focus for ${habitName}`}
          style={[
            styles.focusButton,
            { backgroundColor: habitTintColor, borderColor: habitColor },
          ]}>
          <ClockIcon size={13} color={habitColor} strokeWidth={2.2} />
          <Text style={[styles.focusButtonText, { color: habitColor }]}>
            {habit.focusConfig.minutes < 60
              ? `${habit.focusConfig.minutes}m`
              : `${habit.focusConfig.minutes / 60}h`}
          </Text>
        </Pressable>
      ) : null}

      {/* Checkmark Button */}
      <IconButton
        onPress={() => onToggleToday(habit.id)}
        size={42}
        accessibilityLabel={`${habitName}, ${isDoneToday ? 'done today' : 'mark done today'}`}
        style={[
          styles.checkButton,
          isDoneToday
            ? { backgroundColor: habitColor, borderWidth: 0 }
            : [styles.checkButtonInactive, { borderColor: colors.borderInactive }],
        ]}>
        {isDoneToday ? (
          <CheckmarkIcon size={20} color="#0E0F12" strokeWidth={2.6} />
        ) : null}
      </IconButton>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textContainer: {
    flex: 1,
    minWidth: 0,
  },
  habitName: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '500',
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
  },
  focusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  focusButtonText: {
    fontSize: 11,
    fontWeight: '700',
  },
  checkButton: {
    borderRadius: 21,
    flexShrink: 0,
  },
  checkButtonInactive: {
    borderWidth: 2,
    backgroundColor: 'transparent',
  },
});

export default HabitListItem;
