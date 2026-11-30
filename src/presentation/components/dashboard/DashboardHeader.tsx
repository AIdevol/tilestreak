import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatDisplayHeaderDate } from '../../../core/services/date.utils';
import { ThemeColors } from '../../theme/colors';
import { useThemeColors } from '../../theme/ThemeContext';
import { IconButton } from '../common/IconButton';
import { ArchiveIcon, SettingsIcon } from '../common/SvgIcons';
import { TilestreakLogo } from '../common/TilestreakLogo';

interface DashboardHeaderProps {
  onOpenArchive: () => void;
  onOpenSettings: () => void;
  date?: Date;
}

export function DashboardHeader({
  onOpenArchive,
  onOpenSettings,
  date = new Date(),
}: DashboardHeaderProps) {
  const colors = useThemeColors();
  const formattedDate = formatDisplayHeaderDate(date);

  return (
    <View style={styles.container}>
      <View style={styles.titleSection}>
        <Text style={[styles.dateSubtitle, { color: colors.textSecondary }]}>{formattedDate}</Text>
        <TilestreakLogo
          variant="lockup-horizontal"
          size={28}
          isDark={colors.isDark}
          style={styles.logoLockup}
        />
      </View>

      <View style={styles.actionsSection}>
        <IconButton
          onPress={onOpenArchive}
          accessibilityLabel="Archived habits"
          style={[styles.actionButton, { backgroundColor: colors.buttonBackground }]}>
          <ArchiveIcon size={22} color={colors.textPrimary} />
        </IconButton>

        <IconButton
          onPress={onOpenSettings}
          accessibilityLabel="Settings"
          style={[styles.actionButton, { backgroundColor: colors.buttonBackground }]}>
          <SettingsIcon size={22} color={colors.textPrimary} />
        </IconButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  titleSection: {
    flex: 1,
  },
  dateSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: ThemeColors.textSecondary,
    marginBottom: 4,
    letterSpacing: 0.1,
  },
  logoLockup: {
    paddingVertical: 2,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
    lineHeight: 34,
    color: ThemeColors.textPrimary,
  },
  actionsSection: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    backgroundColor: ThemeColors.buttonBackground,
  },
});
