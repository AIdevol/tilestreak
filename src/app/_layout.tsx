import { DarkTheme, ThemeProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ThemeColors } from '../presentation/theme/colors';

SplashScreen.preventAutoHideAsync().catch(() => {});

const customDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: ThemeColors.background,
    card: ThemeColors.cardBackground,
    text: ThemeColors.textPrimary,
    border: ThemeColors.borderSubtle,
  },
};

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <ThemeProvider value={customDarkTheme}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: ThemeColors.background },
          animation: 'fade',
        }}>
        <Stack.Screen name="index" />
        <Stack.Screen
          name="habit/[id]"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="habit/[id]/calendar"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="habit/[id]/reminders"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="archive"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="checkin"
          options={{
            animation: 'slide_from_right',
          }}
        />
      </Stack>
    </ThemeProvider>
  );
}
