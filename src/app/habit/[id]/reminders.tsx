import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { HabitRemindersScreen } from '../../../presentation/screens/HabitRemindersScreen';

export default function HabitRemindersRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <HabitRemindersScreen habitId={id || ''} />;
}
