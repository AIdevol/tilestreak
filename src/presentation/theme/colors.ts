export interface ThemeColorPalette {
  isDark: boolean;
  background: string;
  cardBackground: string;
  cardBorder: string;
  buttonBackground: string;
  buttonHover: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  borderInactive: string;
  borderSubtle: string;
  cellEmpty: string;
  fabBackground: string;
  fabIcon: string;
  statusBarStyle: 'light' | 'dark';
}

export const DarkThemeColors: ThemeColorPalette = {
  isDark: true,
  background: '#0E0F12',
  cardBackground: '#1A1C21',
  cardBorder: '#2F323A',
  buttonBackground: '#1A1C21',
  buttonHover: '#262930',
  textPrimary: '#F2F3F5',
  textSecondary: '#9A9EA8',
  textMuted: '#7A7E89',
  borderInactive: '#7A7E89',
  borderSubtle: '#2E3138',
  cellEmpty: 'rgba(255, 255, 255, 0.07)',
  fabBackground: '#F2F3F5',
  fabIcon: '#0E0F12',
  statusBarStyle: 'light',
};

export const LightThemeColors: ThemeColorPalette = {
  isDark: false,
  background: '#F6F7F9',
  cardBackground: '#FFFFFF',
  cardBorder: '#E2E5EA',
  buttonBackground: '#FFFFFF',
  buttonHover: '#EDF0F4',
  textPrimary: '#121418',
  textSecondary: '#636A78',
  textMuted: '#949BA8',
  borderInactive: '#CBD2DC',
  borderSubtle: '#E2E5EA',
  cellEmpty: 'rgba(0, 0, 0, 0.06)',
  fabBackground: '#121418',
  fabIcon: '#FFFFFF',
  statusBarStyle: 'dark',
};

let currentPalette: ThemeColorPalette = DarkThemeColors;

export function setActiveThemePalette(palette: ThemeColorPalette) {
  currentPalette = palette;
}

export function getCurrentThemePalette(): ThemeColorPalette {
  return currentPalette;
}

export const ThemeColors: ThemeColorPalette = new Proxy({} as ThemeColorPalette, {
  get(_target, prop: string) {
    return (currentPalette as any)[prop] ?? (DarkThemeColors as any)[prop];
  },
});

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
