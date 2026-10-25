import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { HabitCalendarScreen } from '../../../presentation/screens/HabitCalendarScreen';

export default function HabitCalendarRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <HabitCalendarScreen habitId={id || ''} />;
}
