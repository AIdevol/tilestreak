export const ThemeColors = {
  background: '#0E0F12',
  cardBackground: '#1A1C21',
  buttonBackground: '#1A1C21',
  buttonHover: '#262930',
  textPrimary: '#F2F3F5',
  textSecondary: '#9A9EA8',
  borderInactive: '#7A7E89',
  borderSubtle: '#2E3138',
  cellEmpty: 'rgba(255, 255, 255, 0.07)',
  fabBackground: '#F2F3F5',
  fabIcon: '#0E0F12',
} as const;

export interface ColorOption {
  name: string;
  color: string;
  tint: string;
}

export const HabitColorPalettes: ColorOption[] = [
  { name: 'Green', color: '#4CAF50', tint: 'rgba(76, 175, 80, 0.16)' },
  { name: 'Blue', color: '#2196F3', tint: 'rgba(33, 150, 243, 0.16)' },
  { name: 'Purple', color: '#9C27B0', tint: 'rgba(156, 39, 176, 0.16)' },
  { name: 'Orange', color: '#FF9800', tint: 'rgba(255, 152, 0, 0.16)' },
  { name: 'Red', color: '#F44336', tint: 'rgba(244, 67, 54, 0.16)' },
  { name: 'Cyan', color: '#00BCD4', tint: 'rgba(0, 188, 212, 0.16)' },
  { name: 'Pink', color: '#E91E63', tint: 'rgba(233, 30, 99, 0.16)' },
  { name: 'Amber', color: '#FFC107', tint: 'rgba(255, 193, 7, 0.16)' },
  { name: 'Brown', color: '#795548', tint: 'rgba(121, 85, 72, 0.16)' },
  { name: 'Slate', color: '#607D8B', tint: 'rgba(96, 125, 139, 0.16)' },
  { name: 'Lime', color: '#8BC34A', tint: 'rgba(139, 195, 74, 0.16)' },
  { name: 'Indigo', color: '#3F51B5', tint: 'rgba(63, 81, 181, 0.16)' },
];
