import { useRouter } from 'expo-router';
import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { buildGrid } from '../domain/grid';
import { currentStreak, progressLabel } from '../domain/streak';
import type { Habit } from '../domain/types';
import { useStore } from '../store/useStore';
import { CheckButton } from './CheckButton';
import { TileGrid } from './TileGrid';

interface HabitCardProps {
  habit: Habit;
  onLongPress?: () => void;
  onPress?: () => void;
}

function HabitCardBase({ habit, onLongPress, onPress }: HabitCardProps) {
  const router = useRouter();
  const rows = useStore((s) => s.completions[habit.id]);
  const today = useStore((s) => s.today);
  const ws = useStore((s) => s.settings.weekStart);
  const toggle = useStore((s) => s.toggleCompletion);

  const done = useMemo(() => new Set(Object.keys(rows ?? {})), [rows]);
  const columns = useMemo(
    () =>
      buildGrid({
        weeks: 19,
        today,
        startDate: habit.startDate,
        done,
        weekStart: ws,
      }),
    [done, today, ws, habit.startDate],
  );

  const streak = currentStreak(habit, done, today, ws);
  const progress = progressLabel(habit, done, today, ws);
  const unit =
    habit.frequencyType === 'daily'
      ? 'day'
      : habit.frequencyType === 'weekly'
        ? 'week'
        : 'month';
  const doneToday = done.has(today);

  const handleCardPress = () => {
    if (onPress) {
      onPress();
    } else {
      router.push({ pathname: '/habit/[id]', params: { id: habit.id } });
    }
  };

  return (
    <Pressable
      onLongPress={onLongPress}
      style={styles.cardContainer}
      accessibilityRole="summary">
      <View style={styles.headerRow}>
        <Pressable style={styles.titleArea} onPress={handleCardPress}>
          <Text style={styles.habitName} numberOfLines={1}>
            {habit.name}
          </Text>
          <Text style={styles.streakText}>
            {streak > 0 ? `${streak} ${unit} streak` : 'No streak yet'}
          </Text>
        </Pressable>

        {progress ? <Text style={styles.progressText}>{progress}</Text> : null}

        <CheckButton
          done={doneToday}
          color={habit.color}
          label={`${habit.name}, ${doneToday ? 'done today' : 'mark done today'}`}
          onPress={() => toggle(habit.id, today)}
        />
      </View>

      <View style={styles.gridContainer}>
        <TileGrid
          columns={columns}
          color={habit.color}
          onTap={(d) => toggle(habit.id, d)}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#1A1C21',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2F323A',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  titleArea: {
    flex: 1,
  },
  habitName: {
    color: '#F2F3F5',
    fontSize: 18,
    fontWeight: '600',
  },
  streakText: {
    color: '#9A9EA8',
    fontSize: 12,
    marginTop: 2,
  },
  progressText: {
    color: '#9A9EA8',
    fontSize: 12,
    fontWeight: '600',
  },
  gridContainer: {
    marginTop: 14,
  },
});

export const HabitCard = memo(HabitCardBase);
export default HabitCard;
