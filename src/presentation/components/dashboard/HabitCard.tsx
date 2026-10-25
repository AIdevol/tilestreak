import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Habit } from '../../../core/domain/models/habit.model';
import { StreakCalculatorService } from '../../../core/services/streak-calculator.service';
import { ThemeColors } from '../../theme/colors';
import { IconButton } from '../common/IconButton';
import { CheckmarkIcon, RenderHabitIcon } from '../common/SvgIcons';
import { TileGrid } from './TileGrid';

interface HabitCardProps {
  habit: Habit;
  onToggleToday: (habitId: string) => void;
  onToggleDate?: (habitId: string, dateString: string) => void;
  onPress?: (habit: Habit) => void;
  onLongPress?: (habit: Habit) => void;
}

export const HabitCard = React.memo(function HabitCard({
  habit,
  onToggleToday,
  onToggleDate,
  onPress,
  onLongPress,
}: HabitCardProps) {
  const streakInfo = StreakCalculatorService.calculate(habit);
  const isDoneToday = streakInfo.isCompletedToday;

  return (
    <Pressable
      onPress={() => onPress?.(habit)}
      onLongPress={() => onLongPress?.(habit)}
      delayLongPress={350}
      style={styles.cardContainer}>
      <View style={styles.headerRow}>
        {/* Left Icon Badge */}
        <View
          style={[
            styles.iconBadge,
            {
              backgroundColor: habit.tintColor,
            },
          ]}>
          <RenderHabitIcon
            icon={habit.icon}
            size={22}
            color={habit.color}
          />
        </View>

        {/* Title and Streak Description */}
        <View style={styles.textContainer}>
          <Text style={styles.habitName} numberOfLines={1}>
            {habit.name}
          </Text>
          <Text style={styles.streakText}>
            {streakInfo.streakLabel}
          </Text>
        </View>

        {/* Optional Weekly Progress Indicator (e.g. "2/3") */}
        {streakInfo.progressLabel ? (
          <Text style={styles.progressText}>
            {streakInfo.progressLabel}
          </Text>
        ) : null}

        {/* Completion Check Button */}
        <IconButton
          onPress={() => onToggleToday(habit.id)}
          size={44}
          accessibilityLabel={`${habit.name}, ${isDoneToday ? 'done today' : 'mark done today'}`}
          style={[
            styles.checkButton,
            isDoneToday
              ? { backgroundColor: habit.color, borderWidth: 0 }
              : styles.checkButtonInactive,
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
});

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
});
