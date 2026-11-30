import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { FocusSessionScreen } from '../../presentation/screens/FocusSessionScreen';

export default function FocusRoute() {
  const { id, autostart } = useLocalSearchParams<{ id: string; autostart?: string }>();

  return <FocusSessionScreen habitId={id} autoStart={autostart === 'true'} />;
}
