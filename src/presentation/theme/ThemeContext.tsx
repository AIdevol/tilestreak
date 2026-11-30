import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { AppThemeOption, SceneryThemeId } from '../../core/domain/models/settings.model';
import { settingsRepository } from '../../infrastructure/repositories/async-storage-settings.repository';
import { DarkThemeColors, LightThemeColors, setActiveThemePalette, ThemeColorPalette } from './colors';

interface ThemeContextValue {
  theme: AppThemeOption;
  sceneryTheme: SceneryThemeId | null;
  isDark: boolean;
  colors: ThemeColorPalette;
  setTheme: (theme: AppThemeOption) => void;
  setSceneryTheme: (sceneryTheme: SceneryThemeId | null) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'System',
  sceneryTheme: null,
  isDark: true,
  colors: DarkThemeColors,
  setTheme: () => {},
  setSceneryTheme: () => {},
});

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [currentTheme, setCurrentTheme] = useState<AppThemeOption>('System');
  const [currentScenery, setCurrentScenery] = useState<SceneryThemeId | null>(null);

  useEffect(() => {
    let mounted = true;
    settingsRepository.getSettings().then((s) => {
      if (mounted) {
        if (s.theme) setCurrentTheme(s.theme);
        if (s.sceneryTheme !== undefined) setCurrentScenery(s.sceneryTheme ?? null);
      }
    });
    const unsub = settingsRepository.subscribe((s) => {
      if (mounted) {
        if (s.theme) setCurrentTheme(s.theme);
        if (s.sceneryTheme !== undefined) setCurrentScenery(s.sceneryTheme ?? null);
      }
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const isDark = useMemo(() => {
    if (currentTheme === 'Dark') return true;
    if (currentTheme === 'Light') return false;
    return systemScheme !== 'light'; // Default to dark on system unless system is explicitly light
  }, [currentTheme, systemScheme]);

  const colors = useMemo(() => {
    const basePalette = isDark ? DarkThemeColors : LightThemeColors;
    const palette: ThemeColorPalette = currentScenery
      ? {
          ...basePalette,
          background: 'transparent',
          cardBackground: isDark ? 'rgba(26, 28, 33, 0.78)' : 'rgba(255, 255, 255, 0.82)',
          buttonBackground: isDark ? 'rgba(26, 28, 33, 0.68)' : 'rgba(255, 255, 255, 0.75)',
          buttonHover: isDark ? 'rgba(38, 41, 48, 0.80)' : 'rgba(237, 240, 244, 0.85)',
          borderSubtle: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.08)',
        }
      : basePalette;
    setActiveThemePalette(palette);
    return palette;
  }, [isDark, currentScenery]);

  const contextValue = useMemo<ThemeContextValue>(() => {
    return {
      theme: currentTheme,
      sceneryTheme: currentScenery,
      isDark,
      colors,
      setTheme: (t: AppThemeOption) => {
        setCurrentTheme(t);
        settingsRepository.updateSettings({ theme: t }).catch(() => {});
      },
      setSceneryTheme: (st: SceneryThemeId | null) => {
        setCurrentScenery(st);
        settingsRepository.updateSettings({ sceneryTheme: st }).catch(() => {});
      },
    };
  }, [currentTheme, currentScenery, isDark, colors]);

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
}

export function useThemeColors(): ThemeColorPalette {
  const ctx = useContext(ThemeContext);
  return ctx?.colors ?? (DarkThemeColors as ThemeColorPalette);
}

export function useAppTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

