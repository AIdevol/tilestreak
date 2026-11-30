import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

const PATH = [6, 7, 4, 5, 2]; // tile indexes, in streak order (bottom-left -> bottom-center -> center -> center-right -> top-right)
const ALPHAS = [0.42, 0.58, 0.74, 0.88, 1];

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

interface TileProps {
  lit: boolean;
  alpha: number;
  accent: string;
  empty: string;
  size: number;
  label: string;
  onPress?: () => void;
}

function Tile({ lit, alpha, accent, empty, size, label, onPress }: TileProps) {
  const progress = useSharedValue(lit ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(lit ? 1 : 0, { damping: 12, stiffness: 170 });
  }, [lit, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [empty, rgba(accent, alpha)]),
    transform: [{ scale: 0.9 + 0.1 * progress.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: lit }}>
      <Animated.View
        style={[
          { width: size, height: size, borderRadius: size * 0.26 },
          animatedStyle,
        ]}
      />
    </Pressable>
  );
}

interface LogoMarkProps {
  size?: number;
  accent?: string;
  plate?: string;
  empty?: string;
  autoPlay?: boolean;
  onComplete?: () => void;
}

export function LogoMark({
  size = 220,
  accent = '#5BD66F',
  plate = '#14171D',
  empty = '#232730',
  autoPlay = true,
  onComplete,
}: LogoMarkProps) {
  const [filled, setFilled] = useState(autoPlay ? 0 : 5);

  useEffect(() => {
    if (!autoPlay) return;
    const ids = PATH.map((_, k) =>
      setTimeout(() => setFilled(k + 1), 500 + (k + 1) * 280),
    );
    const done = setTimeout(() => onComplete?.(), 500 + 6 * 280);
    return () => {
      ids.forEach(clearTimeout);
      clearTimeout(done);
    };
  }, [autoPlay, onComplete]);

  const pad = size * 0.08;
  const gap = size * 0.04;
  const tile = (size - 2 * pad - 2 * gap) / 3;

  return (
    <View
      style={[
        styles.plate,
        {
          width: size,
          height: size,
          borderRadius: size * 0.23,
          backgroundColor: plate,
          padding: pad,
          gap,
        },
      ]}>
      {Array.from({ length: 9 }, (_, i) => {
        const step = PATH.indexOf(i);
        return (
          <Tile
            key={i}
            size={tile}
            accent={accent}
            empty={empty}
            alpha={step < 0 ? 0 : ALPHAS[step]}
            lit={step >= 0 && step < filled}
            label={step < 0 ? 'Decoration' : `Day ${step + 1}`}
            onPress={
              step < 0
                ? undefined
                : () => setFilled(filled === step + 1 ? step : step + 1)
            }
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  plate: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
