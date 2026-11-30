export interface TileCell {
  dateString: string; // 'YYYY-MM-DD'
  dayOfWeek: number; // 0 (Mon) to 6 (Sun)
  isToday: boolean;
  isFuture: boolean;
  isCompleted: boolean;
  isFrozen?: boolean;
}

export type TileColumn = TileCell[];
