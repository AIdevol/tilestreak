import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Habit } from '../../../core/domain/models/habit.model';
import { StreakCalculatorService } from '../../../core/services/streak-calculator.service';
import { TileMatrixBuilderService } from '../../../core/services/tile-matrix-builder.service';
import { HabitWidgetService } from '../../../services/habitWidgetService';
import { hapticsService } from '../../../services/haptics';
import { RenderHabitIcon, WidgetIcon } from '../common/SvgIcons';
import { HeroModal } from './HeroModal';

interface WidgetPreviewModalProps {
  visible: boolean;
  habit: Habit | null;
  onClose: () => void;
}

export function WidgetPreviewModal({
  visible,
  habit,
  onClose,
}: WidgetPreviewModalProps) {
  // Build 14-week matrix matching native Android widget
  const matrix = useMemo(() => {
    if (!habit) return [];
    return TileMatrixBuilderService.build(habit, 14);
  }, [habit]);

  if (!habit) return null;

  const streak = StreakCalculatorService.calculate(habit);
  const streakCount = streak.currentStreak;
  const isCompletedToday = Boolean(streak.isCompletedToday);
  const habitColor = habit.color || '#10B981';

  const handlePin = async () => {
    hapticsService.success();
    await HabitWidgetService.pinWidget(habit);
    onClose();
  };

  return (
    <HeroModal
      visible={visible}
      onClose={onClose}
      heroColor={habitColor}
      tagText="HEATMAP WIDGET"
      icon={<WidgetIcon size={32} color="#FFFFFF" strokeWidth={2} />}
      title={habit.name}
      description="Active Home Screen Heatmap Widget"
      primaryButton={{
        text: 'Add to Home Screen',
        onPress: handlePin,
      }}
      secondaryButton={{
        text: 'Close',
        onPress: onClose,
      }}>
      <View style={styles.container}>
        {/* Native Widget Preview Card (Matches Android Home Screen widget) */}
        <View style={styles.widgetCard}>
          {/* Header Row: Exact Habit Icon + Habit Name + Streak Badge */}
          <View style={styles.cardHeader}>
            <View style={styles.habitRow}>
              <View
                style={[
                  styles.iconBubble,
                  { backgroundColor: `${habitColor}22`, borderColor: `${habitColor}40` },
                ]}>
                <RenderHabitIcon
                  icon={habit.icon}
                  size={18}
                  color={habitColor}
                />
              </View>
              <Text style={styles.habitName} numberOfLines={1}>
                {habit.name}
              </Text>
            </View>

            <View
              style={[
                styles.streakPill,
                { backgroundColor: `${habitColor}18`, borderColor: `${habitColor}35` },
              ]}>
              <Text style={[styles.streakText, { color: habitColor }]}>
                🔥 {streakCount}d
              </Text>
            </View>
          </View>

          {/* Heatmap Grid Matrix (14 columns × 7 days) */}
          <View style={styles.heatmapWrapper}>
            <View style={styles.heatmapGrid}>
              {matrix.map((column, colIdx) => (
                <View key={`col-${colIdx}`} style={styles.heatmapColumn}>
                  {column.map((cell, rowIdx) => {
                    if (cell.isFuture) {
                      return (
                        <View
                          key={`cell-${colIdx}-${rowIdx}`}
                          style={[styles.tileCell, styles.futureTile]}
                        />
                      );
                    }

                    if (cell.isCompleted) {
                      return (
                        <View
                          key={`cell-${colIdx}-${rowIdx}`}
                          style={[
                            styles.tileCell,
                            { backgroundColor: habitColor },
                            cell.isToday && styles.todayHighlight,
                          ]}
                        />
                      );
                    }

                    return (
                      <View
                        key={`cell-${colIdx}-${rowIdx}`}
                        style={[
                          styles.tileCell,
                          styles.inactiveTile,
                          cell.isToday && styles.todayHighlight,
                        ]}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          </View>

          {/* Footer Row: Status & App Brand */}
          <View style={styles.cardFooter}>
            <Text
              style={[
                styles.statusText,
                { color: isCompletedToday ? '#10B981' : '#8B949E' },
              ]}>
              {isCompletedToday ? '✓ Completed today' : '○ Today: Incomplete'}
            </Text>
            <Text style={styles.brandText}>TILESTREAK</Text>
          </View>
        </View>

        <Text style={styles.hintNotice}>
          Pins as a live interactive heatmap on your {"phone's"} Home Screen
        </Text>
      </View>
    </HeroModal>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: 4,
    alignItems: 'center',
  },
  widgetCard: {
    width: '100%',
    backgroundColor: '#0D1117',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#21262D',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  iconBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F0F6FC',
    flex: 1,
  },
  streakPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '800',
  },
  heatmapWrapper: {
    width: '100%',
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heatmapGrid: {
    flexDirection: 'row',
    gap: 4.5,
  },
  heatmapColumn: {
    flexDirection: 'column',
    gap: 4.5,
  },
  tileCell: {
    width: 14,
    height: 14,
    borderRadius: 4,
  },
  inactiveTile: {
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#21262D',
  },
  futureTile: {
    backgroundColor: 'transparent',
  },
  todayHighlight: {
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#21262D',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  brandText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#58A6FF',
    letterSpacing: 0.6,
  },
  hintNotice: {
    fontSize: 12,
    color: '#8B949E',
    marginTop: 10,
    textAlign: 'center',
  },
});
