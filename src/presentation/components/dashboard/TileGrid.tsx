import React, { useRef, useEffect } from 'react';
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Habit } from '../../../core/domain/models/habit.model';
import { TileCell, TileColumn } from '../../../core/domain/models/tile.model';
import { TileMatrixBuilderService } from '../../../core/services/tile-matrix-builder.service';
import { useThemeColors } from '../../theme/ThemeContext';

interface TileGridProps {
  habit: Habit;
  onTilePress?: (dateString: string) => void;
}

const CELL_SIZE = 14;
const CELL_GAP = 3;
const CELL_RADIUS = 4;

export function TileGrid({
  habit,
  onTilePress,
}: TileGridProps) {
  const colors = useThemeColors();
  const scrollViewRef = useRef<any>(null);
  const matrix: TileColumn[] = TileMatrixBuilderService.build(habit, 19);
  const habitColor = typeof habit?.color === 'string' && habit.color ? habit.color : '#4CAF50';

  // Auto-scroll to the right (most recent weeks/today) on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: false });
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  const renderCell = (cell: TileCell, cellIndex: number) => {
    let backgroundColor = 'transparent';
    let borderColor = 'transparent';
    let borderWidth = 0;

    if (!cell.isFuture) {
      if (cell.isCompleted) {
        backgroundColor = habitColor;
      } else if (cell.isFrozen) {
        backgroundColor = '#0284C7';
        borderColor = '#38BDF8';
        borderWidth = 1;
      } else {
        backgroundColor = colors.cellEmpty;
      }
    }

    if (cell.isToday) {
      borderWidth = 2;
      borderColor = cell.isCompleted ? colors.textPrimary : habitColor;
    }

    const cellStyle = [
      styles.cell,
      {
        backgroundColor,
        borderColor,
        borderWidth,
      },
    ];

    if (cell.isFuture) {
      return (
        <View
          key={`${cell.dateString}-${cellIndex}`}
          style={[styles.cell, { backgroundColor: 'transparent' }]}
        />
      );
    }

    return (
      <TouchableOpacity
        key={`${cell.dateString}-${cellIndex}`}
        activeOpacity={0.7}
        onPress={() => onTilePress?.(cell.dateString)}
        style={cellStyle}
      />
    );
  };

  return (
    <ScrollView
      ref={scrollViewRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
      style={styles.container}>
      <View style={styles.grid}>
        {matrix.map((column, colIndex) => (
          <View key={`col-${colIndex}`} style={styles.column}>
            {column.map((cell, rowIndex) => renderCell(cell, rowIndex))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 14,
  },
  scrollContent: {
    paddingRight: 2,
  },
  grid: {
    flexDirection: 'row',
    gap: CELL_GAP,
  },
  column: {
    flexDirection: 'column',
    gap: CELL_GAP,
  },
  cell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    borderRadius: CELL_RADIUS,
  },
});
