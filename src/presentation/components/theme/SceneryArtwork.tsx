import React, { useId } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Rect,
  Circle,
  Path,
  G,
  Line,
  Ellipse,
} from 'react-native-svg';
import { SceneryThemeId } from '../../../core/domain/models/settings.model';

export interface SceneryThemeDef {
  id: SceneryThemeId;
  name: string;
  description: string;
  terrain: 'hills' | 'mountains' | 'dunes' | 'waves' | 'forest';
  sky: [string, string, string];
  sun: [number, number, number, string, number]; // [cx, cy, r, color, opacity]
  h: [string, string, string]; // 3 terrain layers
  stars?: boolean;
  aurora?: boolean;
  petals?: boolean;
  rain?: boolean;
}

export const SCENERY_THEMES: SceneryThemeDef[] = [
  {
    id: 'sunset_hills',
    name: 'Sunset Hills',
    description: 'Violet ridges melt into a warm, glowing horizon.',
    terrain: 'hills',
    sky: ['#2B1B4D', '#C8507A', '#FFB36B'],
    sun: [195, 520, 70, '#FFE2A0', 0.95],
    h: ['#7A3A78', '#512663', '#341A4E'],
  },
  {
    id: 'aurora_peaks',
    name: 'Aurora Peaks',
    description: 'Green and violet ribbons dance above frozen mountains.',
    terrain: 'mountains',
    sky: ['#050B24', '#0B2A4A', '#14507A'],
    sun: [300, 120, 26, '#E8F4FF', 0.9],
    h: ['#1B3A5C', '#10263F', '#0A1628'],
    stars: true,
    aurora: true,
  },
  {
    id: 'sakura_dawn',
    name: 'Sakura Dawn',
    description: 'Soft pink light and petals drifting over blossom hills.',
    terrain: 'hills',
    sky: ['#FFD6E5', '#FFB8CC', '#FFE9D6'],
    sun: [195, 560, 80, '#FFF4D6', 0.9],
    h: ['#E88FA8', '#C96F8E', '#9E5075'],
    petals: true,
  },
  {
    id: 'desert_dusk',
    name: 'Desert Dusk',
    description: 'Layered dunes under a burning magenta sky.',
    terrain: 'dunes',
    sky: ['#3A1C71', '#D76D77', '#FFAF7B'],
    sun: [100, 480, 60, '#FFF0B8', 1],
    h: ['#C2703D', '#9A4F2B', '#6B3320'],
  },
  {
    id: 'golden_tide',
    name: 'Golden Tide',
    description: 'Rolling waves catching the last amber light.',
    terrain: 'waves',
    sky: ['#0F2027', '#2C5364', '#F2994A'],
    sun: [195, 600, 64, '#FFD58A', 0.95],
    h: ['#1E6F8C', '#14506B', '#0B3349'],
  },
  {
    id: 'rainy_forest',
    name: 'Rainy Forest',
    description: 'Misty green pines in a quiet downpour.',
    terrain: 'forest',
    sky: ['#1B2A2F', '#3C5659', '#6E8B88'],
    sun: [195, 300, 40, '#DDEEEA', 0.25],
    h: ['#1F4D3F', '#153A30', '#0B2620'],
    rain: true,
  },
  {
    id: 'moonlit_pines',
    name: 'Moonlit Pines',
    description: 'A starry midnight over a silent forest.',
    terrain: 'forest',
    sky: ['#02030A', '#0B1030', '#1B2257'],
    sun: [290, 140, 30, '#F4F1DE', 0.95],
    h: ['#0F1F3A', '#0A1529', '#050B18'],
    stars: true,
  },
  {
    id: 'alpine_gold',
    name: 'Alpine Gold',
    description: 'Sharp blue peaks lit by a golden morning.',
    terrain: 'mountains',
    sky: ['#2E4A7D', '#F2A65A', '#FFE3A3'],
    sun: [210, 470, 56, '#FFF6D0', 1],
    h: ['#4A5D8A', '#33446B', '#1F2B4A'],
  },
];

const TERRAIN_PATHS: Record<string, string> = {
  hills: 'M0 640 C90 580 180 600 260 630 S360 640 390 610 V844 H0 Z',
  mountains: 'M0 700 L70 560 L130 650 L210 500 L290 640 L340 590 L390 660 V844 H0 Z',
  dunes: 'M0 650 C100 600 200 680 390 620 V844 H0 Z',
  waves: 'M0 650 Q49 630 98 650 T195 650 T292 650 T390 650 V844 H0 Z',
  forest:
    'M0 700 L20 640 L40 700 L65 620 L90 700 L120 630 L150 700 L180 610 L210 700 L240 635 L270 700 L300 620 L330 700 L360 640 L390 700 V844 H0 Z',
};

const TERRAIN_TRANSFORMS: Record<string, string[]> = {
  hills: ['', 'translate(390, 70) scale(-1, 1)', 'translate(0, 150)'],
  mountains: ['', 'translate(390, 70) scale(-1, 1)', 'translate(0, 140)'],
  dunes: ['', 'translate(0, 70)', 'translate(390, 140) scale(-1, 1)'],
  waves: ['', 'translate(0, 60)', 'translate(0, 120)'],
  forest: ['translate(0, 20)', 'translate(-25, 95)', 'translate(15, 170)'],
};

const STAR_POINTS: [number, number, number][] = [
  [40, 90, 1.4],
  [96, 150, 1],
  [150, 60, 1.6],
  [210, 120, 1.1],
  [262, 46, 1.3],
  [318, 104, 1.7],
  [354, 176, 1],
  [24, 226, 1.2],
  [120, 260, 1],
  [188, 208, 1.5],
  [286, 232, 1.1],
  [340, 290, 1.3],
  [64, 320, 1],
  [236, 330, 1.2],
];

const RAIN_POINTS: [number, number][] = [
  [30, 40],
  [90, 120],
  [150, 20],
  [210, 160],
  [270, 70],
  [330, 180],
  [60, 250],
  [180, 300],
  [300, 320],
  [120, 400],
  [240, 430],
  [360, 420],
];

const PETAL_POINTS: [number, number, number][] = [
  [60, 110, 30],
  [140, 210, -20],
  [230, 90, 50],
  [320, 250, 10],
  [90, 330, -40],
  [200, 380, 25],
  [300, 440, -10],
  [30, 470, 60],
];

interface SceneryArtworkProps {
  theme: SceneryThemeDef | SceneryThemeId;
  style?: ViewStyle;
  opacity?: number;
}

export function SceneryArtwork({ theme: themeProp, style, opacity = 1 }: SceneryArtworkProps) {
  const uniqueId = useId().replace(/:/g, '_');
  const theme: SceneryThemeDef =
    typeof themeProp === 'string'
      ? SCENERY_THEMES.find((t) => t.id === themeProp) || SCENERY_THEMES[0]
      : themeProp;

  const sun = theme.sun;
  const sunGlowRadius = Math.round(sun[2] * 1.9);
  const terrainPath = TERRAIN_PATHS[theme.terrain] || TERRAIN_PATHS.hills;
  const transforms = TERRAIN_TRANSFORMS[theme.terrain] || ['', '', ''];
  const gradId = `sky_grad_${theme.id}_${uniqueId}`;

  return (
    <View style={[styles.container, style, { opacity }]} pointerEvents="none">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 390 844"
        preserveAspectRatio="xMidYMax slice">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={theme.sky[0]} stopOpacity={1} />
            <Stop offset="55%" stopColor={theme.sky[1]} stopOpacity={1} />
            <Stop offset="100%" stopColor={theme.sky[2]} stopOpacity={1} />
          </LinearGradient>
        </Defs>

        {/* Sky Gradient Background */}
        <Rect width="390" height="844" fill={`url(#${gradId})`} />

        {/* Sun Glow Ambient Outer Circle */}
        <Circle
          cx={sun[0]}
          cy={sun[1]}
          r={sunGlowRadius}
          fill={sun[3]}
          opacity={sun[4] * 0.22}
        />

        {/* Sun / Moon Core Circle */}
        <Circle
          cx={sun[0]}
          cy={sun[1]}
          r={sun[2]}
          fill={sun[3]}
          opacity={sun[4]}
        />

        {/* Stars Layer */}
        {theme.stars && (
          <G opacity={0.9}>
            {STAR_POINTS.map((p, idx) => (
              <Circle
                key={`star_${idx}`}
                cx={p[0]}
                cy={p[1]}
                r={p[2]}
                fill="#FFFFFF"
                opacity={0.88}
              />
            ))}
          </G>
        )}

        {/* Aurora Ribbons */}
        {theme.aurora && (
          <G>
            <Path
              d="M0 230 C90 120 200 300 390 150 L390 250 C220 390 120 210 0 340 Z"
              fill="#5EF2B0"
              opacity={0.55}
            />
            <Path
              d="M0 330 C110 250 230 400 390 270 L390 340 C240 470 110 330 0 420 Z"
              fill="#9B7CFF"
              opacity={0.45}
            />
          </G>
        )}

        {/* 3-Tier Layered Terrain */}
        {transforms.map((transformStr, idx) => {
          const color = theme.h[idx] || theme.h[0];
          return (
            <G key={`terrain_${idx}`} transform={transformStr || undefined}>
              <Path d={terrainPath} fill={color} />
            </G>
          );
        })}

        {/* Rain Layer */}
        {theme.rain && (
          <G opacity={0.7}>
            {RAIN_POINTS.map((p, idx) => (
              <Line
                key={`rain_${idx}`}
                x1={p[0]}
                y1={p[1]}
                x2={p[0] - 16}
                y2={p[1] + 50}
                stroke="#FFFFFF"
                strokeWidth={1.2}
              />
            ))}
          </G>
        )}

        {/* Sakura Petals Layer */}
        {theme.petals && (
          <G opacity={0.85}>
            {PETAL_POINTS.map((p, idx) => (
              <Ellipse
                key={`petal_${idx}`}
                cx={p[0]}
                cy={p[1]}
                rx={7}
                ry={4}
                transform={`rotate(${p[2]}, ${p[0]}, ${p[1]})`}
                fill="#FFFFFF"
              />
            ))}
          </G>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
});

