import React, { useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Habit } from '../../../core/domain/models/habit.model';
import { ThemeColors } from '../../theme/colors';
import { DragHandleIcon, RenderHabitIcon } from '../common/SvgIcons';

interface ReorderHabitsViewProps {
  habits: Habit[];
  onDone: (reorderedHabits: Habit[]) => void;
}

interface ReorderRowProps {
  habit: Habit;
  index: number;
  total: number;
  isLifted: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onStartDrag: (index: number) => void;
  onDragMove: (fromIndex: number, dy: number) => void;
  onEndDrag: () => void;
}

function ReorderRow({
  habit,
  index,
  isLifted,
  onMoveUp,
  onMoveDown,
  onStartDrag,
  onDragMove,
  onEndDrag,
}: ReorderRowProps) {
  const panY = useMemo(() => new Animated.Value(0), []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: (_, gestureState) => Math.abs(gestureState.dy) > 2,
        onMoveShouldSetPanResponderCapture: (_, gestureState) => Math.abs(gestureState.dy) > 2,
        onPanResponderGrant: () => {
          onStartDrag(index);
        },
        onPanResponderMove: (_, gestureState) => {
          panY.setValue(gestureState.dy);
          onDragMove(index, gestureState.dy);
        },
        onPanResponderRelease: (_, gestureState) => {
          // If it was just a tap without dragging (dy < 6), trigger convenient nudge
          if (Math.abs(gestureState.dy) < 6 && Math.abs(gestureState.dx) < 6) {
            if (index > 0) {
              onMoveUp();
            } else {
              onMoveDown();
            }
          }
          Animated.spring(panY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 120,
            friction: 10,
          }).start(() => {
            onEndDrag();
          });
        },
        onPanResponderTerminate: () => {
          Animated.spring(panY, {
            toValue: 0,
            useNativeDriver: true,
          }).start(() => {
            onEndDrag();
          });
        },
      }),
    [index, onDragMove, onEndDrag, onMoveDown, onMoveUp, onStartDrag, panY]
  );

  const subText =
    habit.frequency.type === 'weekly'
      ? `${habit.frequency.targetDaysPerWeek || 3} per week`
      : 'Daily';

  return (
    <Animated.View
      style={[
        styles.rowContainer,
        isLifted ? styles.rowLifted : styles.rowBase,
        {
          transform: [
            { scale: isLifted ? 1.03 : 1 },
            { translateY: isLifted ? panY : 0 },
          ],
          zIndex: isLifted ? 100 : 1,
        },
      ]}>
      {/* Icon */}
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: habit.tintColor },
        ]}>
        <RenderHabitIcon icon={habit.icon} size={22} color={habit.color} />
      </View>

      {/* Habit Details */}
      <View style={styles.textContainer}>
        <Text style={styles.habitName} numberOfLines={1}>
          {habit.name}
        </Text>
        <Text style={styles.habitSub}>{subText}</Text>
      </View>

      {/* Drag Handle */}
      <View
        {...panResponder.panHandlers}
        accessibilityRole="button"
        accessibilityLabel={`Drag to reorder ${habit.name}`}
        style={styles.handleButton}>
        <DragHandleIcon size={22} color={isLifted ? '#FFFFFF' : '#C4C7CF'} />
      </View>
    </Animated.View>
  );
}

export function ReorderHabitsView({ habits, onDone }: ReorderHabitsViewProps) {
  const [items, setItems] = useState<Habit[]>(() => [...habits]);
  const [liftedIndex, setLiftedIndex] = useState<number | null>(null);
  const dragAccumulator = useRef(0);

  const swapItems = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= items.length || fromIndex === toIndex) return;

    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
    setLiftedIndex(toIndex);
  };

  const handleDragMove = (fromIndex: number, dy: number) => {
    const ROW_HEIGHT = 68; // approx row height + gap
    const deltaSteps = Math.trunc((dy - dragAccumulator.current) / ROW_HEIGHT);

    if (deltaSteps !== 0) {
      const targetIndex = fromIndex + deltaSteps;
      if (targetIndex >= 0 && targetIndex < items.length) {
        swapItems(fromIndex, targetIndex);
        dragAccumulator.current += deltaSteps * ROW_HEIGHT;
      }
    }
  };

  const handleStartDrag = (index: number) => {
    dragAccumulator.current = 0;
    setLiftedIndex(index);
  };

  const handleEndDrag = () => {
    dragAccumulator.current = 0;
    setLiftedIndex(null);
  };

  const handleMoveUp = (index: number) => {
    swapItems(index, index - 1);
  };

  const handleMoveDown = (index: number) => {
    swapItems(index, index + 1);
  };

  return (
    <View style={styles.screen}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerTextCol}>
          <Text style={styles.subtitle}>Hold and drag to reorder</Text>
          <Text style={styles.title}>Reorder</Text>
        </View>

        <Pressable
          onPress={() => onDone(items)}
          accessibilityRole="button"
          accessibilityLabel="Done reordering"
          style={({ pressed }) => [
            styles.doneButton,
            pressed && styles.doneButtonPressed,
          ]}>
          <Text style={styles.doneButtonText}>Done</Text>
        </Pressable>
      </View>

      {/* List of Reorderable Habits */}
      <ScrollView
        style={styles.scrollList}
        contentContainerStyle={styles.scrollContent}
        scrollEnabled={liftedIndex === null}
        showsVerticalScrollIndicator={false}>
        <View style={styles.rowsList}>
          {items.map((habit, idx) => (
            <ReorderRow
              key={habit.id}
              habit={habit}
              index={idx}
              total={items.length}
              isLifted={liftedIndex === idx}
              onMoveUp={() => handleMoveUp(idx)}
              onMoveDown={() => handleMoveDown(idx)}
              onStartDrag={handleStartDrag}
              onDragMove={handleDragMove}
              onEndDrag={handleEndDrag}
            />
          ))}
        </View>

        {/* Footer Note */}
        <Text style={styles.footerNote}>
          The order is saved when you tap Done. Archive or delete a habit from its
          long-press menu.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ThemeColors.background,
    paddingTop: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  headerTextCol: {
    flex: 1,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: ThemeColors.textSecondary,
    marginBottom: 2,
    letterSpacing: 0.1,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
    lineHeight: 34,
    color: ThemeColors.textPrimary,
  },
  doneButton: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 22,
    backgroundColor: ThemeColors.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButtonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  doneButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: ThemeColors.background,
  },
  scrollList: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
  rowsList: {
    flexDirection: 'column',
    gap: 10,
    marginTop: 12,
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    paddingVertical: 12,
    paddingLeft: 16,
    paddingRight: 12,
  },
  rowBase: {
    backgroundColor: ThemeColors.cardBackground,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  rowLifted: {
    backgroundColor: '#242730',
    borderWidth: 1,
    borderColor: 'rgba(242, 243, 245, 0.18)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 10,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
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
  habitSub: {
    fontSize: 12,
    fontWeight: '500',
    color: ThemeColors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  handleButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  footerNote: {
    marginTop: 24,
    marginHorizontal: 4,
    fontSize: 13,
    lineHeight: 19,
    color: ThemeColors.textSecondary,
  },
});
