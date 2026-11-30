import React from 'react';
import { StyleSheet } from 'react-native';
import { ThemeColors } from '../../theme/colors';
import { useThemeColors } from '../../theme/ThemeContext';
import { IconButton } from '../common/IconButton';
import { PlusIcon } from '../common/SvgIcons';

interface FloatingActionButtonProps {
  onPress: () => void;
}

export function FloatingActionButton({ onPress }: FloatingActionButtonProps) {
  const colors = useThemeColors();
  return (
    <IconButton
      onPress={onPress}
      size={56}
      accessibilityLabel="Add habit"
      style={[styles.fab, { backgroundColor: colors.fabBackground }]}>
      <PlusIcon size={26} color={colors.fabIcon} strokeWidth={2.4} />
    </IconButton>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 28,
    backgroundColor: ThemeColors.fabBackground,
    borderRadius: 28,
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
  },
});
