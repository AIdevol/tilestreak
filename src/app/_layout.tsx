import * as Linking from 'expo-linking';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo } from 'react';
import { AppState, DeviceEventEmitter, StyleSheet, View } from 'react-native';
import { DarkThemeColors, LightThemeColors } from '../presentation/theme/colors';
import { AppThemeProvider, useAppTheme } from '../presentation/theme/ThemeContext';
import { ReminderAlertModal } from '../presentation/components/modals/ReminderAlertModal';
import { ShortsSideRunningClock } from '../presentation/components/focus/ShortsSideRunningClock';
import { reminderAlertService } from '../services/reminderAlertService';
import { nativeAppBlocker } from '../services/nativeAppBlocker';
import { ensurePermission, initNotifications, rescheduleAll } from '../services/notifications';
import { initPurchases } from '../services/purchases';
import { useStore } from '../store/useStore';
import { SceneryArtwork } from '../presentation/components/theme/SceneryArtwork';

SplashScreen.preventAutoHideAsync().catch(() => {});

function handleDeepLink(url: string | null) {
  if (!url) return;
  const logMatch = url.match(/^tilestreak:\/\/log\/(.+)$/);
  if (logMatch) {
    const habitId = logMatch[1];
    const st = useStore.getState();
    if (!st.completions[habitId]?.[st.today]) {
      st.toggleCompletion(habitId, st.today);
    }
    return;
  }

  const reminderMatch = url.match(/^tilestreak:\/\/reminder\/(.+)$/);
  if (reminderMatch) {
    const habitId = reminderMatch[1];
    reminderAlertService.triggerReminderAlert({ habitId });
    router.replace('/');
    return;
  }

  if (url.includes('tilestreak://checkin')) {
    router.push('/checkin');
    return;
  }

  if (url.includes('tilestreak://paywall')) {
    router.push('/paywall');
    return;
  }

  const habitMatch = url.match(/^tilestreak:\/\/habit\/(.+)$/);
  if (habitMatch) {
    const habitId = habitMatch[1];
    router.push({ pathname: '/habit/[id]', params: { id: habitId } });
    return;
  }

  const focusMatch = url.match(/^tilestreak:\/\/focus\/(.+)$/);
  if (focusMatch) {
    const habitId = focusMatch[1];
    router.push({ pathname: '/focus/[id]', params: { id: habitId } });
    return;
  }

  if (url.includes('tilestreak://blocked')) {
    const parsed = Linking.parse(url);
    const app = (parsed.queryParams?.app as string) || 'YouTube';
    const pkg = (parsed.queryParams?.package as string) || 'com.google.android.youtube';
    const habitId = (parsed.queryParams?.habitId as string) || '';
    router.push({
      pathname: '/blocked',
      params: { app, package: pkg, habitId },
    });
    return;
  }
}

function NavigationRoot() {
  const { isDark, colors, sceneryTheme } = useAppTheme();

  const themeToUse = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    const baseColors = isDark ? DarkThemeColors : LightThemeColors;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: sceneryTheme ? 'transparent' : baseColors.background,
        card: baseColors.cardBackground,
        text: baseColors.textPrimary,
        border: baseColors.borderSubtle,
      },
    };
  }, [isDark, sceneryTheme]);

  return (
    <ThemeProvider value={themeToUse}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={{ flex: 1, backgroundColor: isDark ? '#0D0C12' : '#F4F1EC' }}>
        {sceneryTheme && (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <SceneryArtwork theme={sceneryTheme} opacity={0.88} />
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: isDark
                    ? 'rgba(13, 12, 18, 0.38)'
                    : 'rgba(255, 255, 255, 0.22)',
                },
              ]}
            />
          </View>
        )}
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'fade',
          }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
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
          name="settings/week-start"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="settings/theme"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="settings/daily-checkin"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="settings/notifications"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="settings/backup"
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
        <Stack.Screen
          name="backup"
          options={{
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="focus/[id]"
          options={{
            presentation: 'fullScreenModal',
            animation: 'fade',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="blocked"
          options={{
            presentation: 'fullScreenModal',
            animation: 'fade',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="paywall"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="reminder/[id]"
          options={{
            animation: 'fade',
          }}
        />
        </Stack>
        <ReminderAlertModal />
        <ShortsSideRunningClock />
      </View>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    useStore.getState().init();
    const stopNotifications = initNotifications();
    ensurePermission().then(() => {
      rescheduleAll().catch(() => {});
    });
    initPurchases().catch(() => {});

    Linking.getInitialURL().then(handleDeepLink).catch(() => {});
    const linkSub = Linking.addEventListener('url', (e) => handleDeepLink(e.url));

    // Active in-app reminder ticker: checks due reminders every 5 seconds
    reminderAlertService.checkDueReminders().catch(() => {});
    const reminderInterval = setInterval(() => {
      reminderAlertService.checkDueReminders().catch(() => {});
    }, 5000);

    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        useStore.getState().refreshToday();
        rescheduleAll().catch(() => {});
        reminderAlertService.checkDueReminders().catch(() => {});

        // Instantly route to /blocked if app was brought to front due to intercepted distraction
        nativeAppBlocker.getLastBlockedEvent().then((last) => {
          if (last && last.package && Date.now() - last.timestamp < 12000) {
            nativeAppBlocker.clearLastBlockedEvent().catch(() => {});
            router.push({
              pathname: '/blocked',
              params: {
                app: last.app || 'YouTube',
                package: last.package,
              },
            });
          }
        }).catch(() => {});
      }
    });

    // Instant native blocker intercept listener
    const blockedSub = DeviceEventEmitter.addListener('onBlockedAppIntercepted', (data) => {
      nativeAppBlocker.clearLastBlockedEvent().catch(() => {});
      router.push({
        pathname: '/blocked',
        params: {
          app: data?.app || 'YouTube',
          package: data?.package || 'com.google.android.youtube',
        },
      });
    });

    return () => {
      stopNotifications();
      clearInterval(reminderInterval);
      linkSub.remove();
      appSub.remove();
      blockedSub.remove();
    };
  }, []);

  return (
    <AppThemeProvider>
      <NavigationRoot />
    </AppThemeProvider>
  );
}
