import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { reminderAlertService } from '../../services/reminderAlertService';

export default function ReminderDeepLinkScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  useEffect(() => {
    if (id) {
      reminderAlertService.triggerReminderAlert({ habitId: String(id) });
    }
    // Instantly return to dashboard with active modal presentation
    const timer = setTimeout(() => {
      router.replace('/');
    }, 100);

    return () => clearTimeout(timer);
  }, [id]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#4CAF50" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0C12',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
