import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { useThemeColors } from '../../theme/ThemeContext';

export type TilestreakLogoVariant =
  | 'mark'
  | 'mark-no-plate'
  | 'mark-mono'
  | 'lockup-horizontal'
  | 'lockup-stacked'
  | 'wordmark';

export interface TilestreakLogoProps {
  /** Logo variation matching brand sheet */
  variant?: TilestreakLogoVariant;
  /** Primary size in points (default: 32) */
  size?: number;
  /** Explicit dark mode override; defaults to current theme */
  isDark?: boolean;
  /** Force monochrome rendering */
  mono?: boolean;
  /** Optional container style */
  style?: StyleProp<ViewStyle>;
  /** Optional press handler */
  onPress?: () => void;
  /** Accessible label */
  accessibilityLabel?: string;
}

interface MarkSvgProps {
  size: number;
  isDark: boolean;
  withPlate?: boolean;
  mono?: boolean;
  onlyStreak?: boolean;
}

export function TilestreakMarkSvg({
  size,
  isDark,
  withPlate = true,
  mono = false,
  onlyStreak = false,
}: MarkSvgProps) {
  const plateColor = isDark ? '#14171D' : '#FFFFFF';
  const inactiveColor = isDark ? '#232730' : '#E5E7EB';

  // Tile dimensions on 100x100 viewBox
  const tileSize = 20;
  const tileRadius = 5.2;
  const gap = 6;
  const margin = 14; // (100 - (3*20 + 2*6)) / 2 = 14

  // Streak colors
  let streakFills: string[];
  let streakOpacities: number[];

  if (mono) {
    if (isDark) {
      streakFills = ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'];
      streakOpacities = [0.4, 0.56, 0.72, 0.88, 1];
    } else {
      streakFills = ['#000000', '#000000', '#000000', '#000000', '#000000'];
      streakOpacities = [0.38, 0.54, 0.7, 0.85, 1];
    }
  } else if (isDark) {
    streakFills = ['#5BD66F', '#5BD66F', '#5BD66F', '#5BD66F', '#5BD66F'];
    streakOpacities = [0.42, 0.58, 0.74, 0.88, 1];
  } else {
    streakFills = ['#86EFAC', '#4ADE80', '#22C55E', '#16A34A', '#15803D'];
    streakOpacities = [1, 1, 1, 1, 1];
  }

  // Active path in 3x3 grid:
  // row 2 col 0 (step 0), row 2 col 1 (step 1), row 1 col 1 (step 2), row 1 col 2 (step 3), row 0 col 2 (step 4)
  const streakIndices = [
    { row: 2, col: 0, step: 0 },
    { row: 2, col: 1, step: 1 },
    { row: 1, col: 1, step: 2 },
    { row: 1, col: 2, step: 3 },
    { row: 0, col: 2, step: 4 },
  ];

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      {withPlate && (
        <Rect
          x="0"
          y="0"
          width="100"
          height="100"
          rx="22.2"
          fill={plateColor}
          stroke={!isDark && !mono ? '#E2E8F0' : undefined}
          strokeWidth={!isDark && !mono ? 1.5 : 0}
        />
      )}

      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => {
          const x = margin + c * (tileSize + gap);
          const y = margin + r * (tileSize + gap);
          const active = streakIndices.find((s) => s.row === r && s.col === c);

          if (active) {
            return (
              <Rect
                key={`tile-${r}-${c}`}
                x={x}
                y={y}
                width={tileSize}
                height={tileSize}
                rx={tileRadius}
                fill={streakFills[active.step]}
                fillOpacity={streakOpacities[active.step]}
              />
            );
          }

          if (onlyStreak) return null;

          return (
            <Rect
              key={`tile-${r}-${c}`}
              x={x}
              y={y}
              width={tileSize}
              height={tileSize}
              rx={tileRadius}
              fill={inactiveColor}
            />
          );
        }),
      )}
    </Svg>
  );
}

export function TilestreakLogo({
  variant = 'mark',
  size = 32,
  isDark: propIsDark,
  mono = false,
  style,
  onPress,
  accessibilityLabel = 'Tilestreak',
}: TilestreakLogoProps) {
  const colors = useThemeColors();
  const isDark = propIsDark !== undefined ? propIsDark : colors.isDark;

  const wordTileColor = mono
    ? isDark
      ? '#FFFFFF'
      : '#000000'
    : isDark
      ? '#FFFFFF'
      : '#0F172A';

  const wordStreakColor = mono
    ? isDark
      ? '#FFFFFF'
      : '#000000'
    : isDark
      ? '#5BD66F'
      : '#16A34A';

  const fontSize = Math.round(size * 0.78);

  const renderContent = () => {
    switch (variant) {
      case 'mark':
        return <TilestreakMarkSvg size={size} isDark={isDark} mono={mono} withPlate={true} />;

      case 'mark-no-plate':
        return (
          <TilestreakMarkSvg
            size={size}
            isDark={isDark}
            mono={mono}
            withPlate={false}
            onlyStreak={false}
          />
        );

      case 'mark-mono':
        return (
          <TilestreakMarkSvg
            size={size}
            isDark={isDark}
            mono={true}
            withPlate={false}
            onlyStreak={true}
          />
        );

      case 'wordmark':
        return (
          <View style={styles.wordmarkRow}>
            <Text
              style={[
                styles.wordTile,
                { fontSize, color: wordTileColor, letterSpacing: -fontSize * 0.03 },
              ]}>
              Tile
            </Text>
            <Text
              style={[
                styles.wordStreak,
                { fontSize, color: wordStreakColor, letterSpacing: -fontSize * 0.03 },
              ]}>
              streak
            </Text>
          </View>
        );

      case 'lockup-stacked':
        return (
          <View style={styles.stackedContainer}>
            <TilestreakMarkSvg size={size} isDark={isDark} mono={mono} withPlate={true} />
            <View style={[styles.wordmarkRow, { marginTop: Math.round(size * 0.22) }]}>
              <Text
                style={[
                  styles.wordTile,
                  {
                    fontSize: Math.round(size * 0.42),
                    color: wordTileColor,
                    letterSpacing: -0.5,
                  },
                ]}>
                Tile
              </Text>
              <Text
                style={[
                  styles.wordStreak,
                  {
                    fontSize: Math.round(size * 0.42),
                    color: wordStreakColor,
                    letterSpacing: -0.5,
                  },
                ]}>
                streak
              </Text>
            </View>
          </View>
        );

      case 'lockup-horizontal':
      default:
        return (
          <View style={styles.horizontalRow}>
            <TilestreakMarkSvg
              size={size}
              isDark={isDark}
              mono={mono}
              withPlate={!mono}
              onlyStreak={mono}
            />
            <View style={[styles.wordmarkRow, { marginLeft: Math.round(size * 0.32) }]}>
              <Text
                style={[
                  styles.wordTile,
                  {
                    fontSize,
                    color: wordTileColor,
                    letterSpacing: -fontSize * 0.025,
                  },
                ]}>
                Tile
              </Text>
              <Text
                style={[
                  styles.wordStreak,
                  {
                    fontSize,
                    color: wordStreakColor,
                    letterSpacing: -fontSize * 0.025,
                  },
                ]}>
                streak
              </Text>
            </View>
          </View>
        );
    }
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={style}>
        {renderContent()}
      </Pressable>
    );
  }

  return <View style={style}>{renderContent()}</View>;
}

const styles = StyleSheet.create({
  horizontalRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackedContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  wordTile: {
    fontWeight: '600',
  },
  wordStreak: {
    fontWeight: '800',
  },
});

