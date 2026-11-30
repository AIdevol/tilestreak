import React, { memo } from 'react';
import Svg, { Rect } from 'react-native-svg';
import type { Cell } from '../domain/grid';

interface TileGridProps {
  columns: Cell[][];
  color: string;
  size?: number; // 14 on Dashboard, 16 on Detail
  gap?: number; // 3
  onTap?: (date: string) => void;
  onLongPress?: (date: string) => void;
}

function TileGridBase({
  columns,
  color,
  size = 14,
  gap = 3,
  onTap,
  onLongPress,
}: TileGridProps) {
  const step = size + gap;
  const width = Math.max(0, columns.length * step - gap);
  const height = 7 * step - gap;

  return (
    <Svg width={width} height={height}>
      {columns.map((col, x) =>
        col.map((c, y) => {
          if (c.state === 'future' || c.state === 'before') return null;
          const done = c.state === 'done';
          return (
            <Rect
              key={c.date}
              x={x * step}
              y={y * step}
              width={size}
              height={size}
              rx={4}
              fill={done ? color : 'rgba(255, 255, 255, 0.07)'}
              stroke={c.isToday ? (done ? '#F2F3F5' : color) : 'none'}
              strokeWidth={c.isToday ? 2 : 0}
              onPress={onTap ? () => onTap(c.date) : undefined}
              onLongPress={onLongPress ? () => onLongPress(c.date) : undefined}
            />
          );
        }),
      )}
    </Svg>
  );
}

export const TileGrid = memo(TileGridBase);
export default TileGrid;
