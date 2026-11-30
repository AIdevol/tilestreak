import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Habit } from '../../../core/domain/models/habit.model';
import { StreakCalculatorService } from '../../../core/services/streak-calculator.service';
import { useStore } from '../../../store/useStore';
import { ThemeColors } from '../../theme/colors';
import { useThemeColors } from '../../theme/ThemeContext';
import { IconButton } from '../common/IconButton';
import { CheckmarkIcon, ClockIcon, RenderHabitIcon } from '../common/SvgIcons';
import { TileGrid } from './TileGrid';

export interface HabitCardProps {
  habit: Habit;
  onToggleToday: (habitId: string) => void;
  onToggleDate?: (habitId: string, dateString: string) => void;
  onPress?: (habit: Habit) => void;
  onLongPress?: (habit: Habit) => void;
}

export function HabitCard({
  habit,
  onToggleToday,
  onToggleDate,
  onPress,
  onLongPress,
}: HabitCardProps) {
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
  const streakText = `${streakInfo.currentStreak || 0} day streak`;

  return (
    <Pressable
      onPress={() => onPress?.(habit)}
      onLongPress={() => onLongPress?.(habit)}
      delayLongPress={350}
      style={[styles.cardContainer, { backgroundColor: colors.cardBackground }]}>
      <View style={styles.headerRow}>
        {/* Left Icon Badge */}
        <View
          style={[
            styles.iconBadge,
            {
              backgroundColor: habitTintColor,
            },
          ]}>
          <RenderHabitIcon
            icon={habitIcon}
            size={22}
            color={habitColor}
          />
        </View>

        {/* Title and Streak Description */}
        <View style={styles.textContainer}>
          <Text style={[styles.habitName, { color: colors.textPrimary }]} numberOfLines={1}>
            {habitName}
          </Text>
          <Text style={[styles.streakText, { color: colors.textSecondary }]}>
            {streakText}
          </Text>
        </View>

        {/* Optional Weekly Progress Indicator (e.g. "2/3") */}
        {streakInfo.progressLabel ? (
          <Text style={[styles.progressText, { color: colors.textSecondary }]}>
            {streakInfo.progressLabel}
          </Text>
        ) : null}

        {/* Optional Focus Quick-Start Button */}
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
            accessibilityLabel={`Start focus session for ${habitName}`}
            style={[
              styles.cardFocusButton,
              { backgroundColor: habitTintColor, borderColor: habitColor },
            ]}>
            <ClockIcon size={14} color={habitColor} strokeWidth={2.2} />
            <Text style={[styles.cardFocusButtonText, { color: habitColor }]}>
              {habit.focusConfig.minutes < 60
                ? `${habit.focusConfig.minutes}m`
                : `${habit.focusConfig.minutes / 60}h`}
            </Text>
          </Pressable>
        ) : null}

        {/* Completion Check Button */}
        <IconButton
          onPress={() => onToggleToday(habit.id)}
          size={44}
          accessibilityLabel={`${habitName}, ${isDoneToday ? 'done today' : 'mark done today'}`}
          style={[
            styles.checkButton,
            isDoneToday
              ? { backgroundColor: habitColor, borderWidth: 0 }
              : [styles.checkButtonInactive, { borderColor: colors.borderInactive }],
          ]}>
          {isDoneToday ? (
            <CheckmarkIcon size={22} color="#0E0F12" strokeWidth={2.6} />
          ) : null}
        </IconButton>
      </View>

      {/* GitHub-style Tile Matrix */}
      <TileGrid
        habit={habit}
        onTilePress={(dateStr) => onToggleDate?.(habit.id, dateStr)}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: ThemeColors.cardBackground,
    borderRadius: 16,
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    color: ThemeColors.textPrimary,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '500',
    color: ThemeColors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    color: ThemeColors.textSecondary,
    marginRight: 2,
  },
  checkButton: {
    borderRadius: 22,
    flexShrink: 0,
  },
  checkButtonInactive: {
    borderWidth: 2,
    borderColor: ThemeColors.borderInactive,
    backgroundColor: 'transparent',
  },
  cardFocusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  cardFocusButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
});

export default HabitCard;
