import React, { useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ThemeColors } from '../../theme/colors';
import { useThemeColors } from '../../theme/ThemeContext';
import { useTranslation } from '../../../i18n/useTranslation';

interface DashboardEmptyStateProps {
  onCreateHabit: () => void;
}

interface TileCellData {
  id: string;
  backgroundColor: string;
}

const COLUMN_HEIGHTS = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5];
const NUM_COLUMNS = 10;
const NUM_ROWS = 5;

export function DashboardEmptyState({ onCreateHabit }: DashboardEmptyStateProps) {
  const colors = useThemeColors();
  const { t } = useTranslation();
  // Precompute the decorative rising streak matrix (10 columns x 5 rows)
  const columns = useMemo(() => {
    const cols: TileCellData[][] = [];

    for (let c = 0; c < NUM_COLUMNS; c++) {
      const colCells: TileCellData[] = [];
      const height = COLUMN_HEIGHTS[c];
      const opacity = (0.45 + 0.055 * c).toFixed(2);

      for (let r = 0; r < NUM_ROWS; r++) {
        // In a 5-row column, row 4 is the bottom, row 0 is the top
        const isLit = 4 - r < height;
        colCells.push({
          id: `col-${c}-row-${r}`,
          backgroundColor: isLit
            ? `rgba(76, 175, 80, ${opacity})`
            : colors.cellEmpty,
        });
      }

      cols.push(colCells);
    }

    return cols;
  }, [colors.cellEmpty]);

  return (
    <View style={styles.container}>
      {/* Illustrative contribution stair grid */}
      <View style={styles.gridContainer}>
        {columns.map((column, colIdx) => (
          <View key={`col-${colIdx}`} style={styles.gridColumn}>
            {column.map((cell) => (
              <View
                key={cell.id}
                style={[
                  styles.tileCell,
                  { backgroundColor: cell.backgroundColor },
                ]}
              />
            ))}
          </View>
        ))}
      </View>

      {/* Title & Description */}
      <Text style={[styles.title, { color: colors.textPrimary }]}>{t.dashboard.emptyTitle}</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {t.dashboard.emptySubtitle}
      </Text>

      {/* Primary Action Button */}
      <Pressable
        onPress={onCreateHabit}
        accessibilityRole="button"
        accessibilityLabel={t.dashboard.createFirstHabit}
        style={({ pressed }) => [
          styles.actionButton,
          { backgroundColor: colors.textPrimary },
          pressed && styles.actionButtonPressed,
        ]}>
        <Text style={[styles.actionButtonText, { color: colors.isDark ? '#0E0F12' : '#FFFFFF' }]}>
          {t.dashboard.createFirstHabit}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 96,
    paddingHorizontal: 24,
  },
  gridContainer: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 40,
  },
  gridColumn: {
    flexDirection: 'column',
    gap: 4,
  },
  tileCell: {
    width: 18,
    height: 18,
    borderRadius: 5,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: ThemeColors.textPrimary,
    letterSpacing: -0.2,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: ThemeColors.textSecondary,
    maxWidth: 270,
    marginBottom: 28,
    textAlign: 'center',
  },
  actionButton: {
    height: 52,
    paddingHorizontal: 28,
    borderRadius: 14,
    backgroundColor: ThemeColors.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  actionButtonText: {
    color: ThemeColors.background,
    fontSize: 16,
    fontWeight: '600',
  },
});
