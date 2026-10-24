import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatDisplayHeaderDate } from '../../../core/services/date.utils';
import { ThemeColors } from '../../theme/colors';
import { IconButton } from '../common/IconButton';
import { ArchiveIcon, SettingsIcon } from '../common/SvgIcons';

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
  const formattedDate = formatDisplayHeaderDate(date);

  return (
    <View style={styles.container}>
      <View style={styles.titleSection}>
        <Text style={styles.dateSubtitle}>{formattedDate}</Text>
        <Text style={styles.appTitle}>Tilestreak</Text>
      </View>

      <View style={styles.actionsSection}>
        <IconButton
          onPress={onOpenArchive}
          accessibilityLabel="Archived habits"
          style={styles.actionButton}>
          <ArchiveIcon size={22} color={ThemeColors.textPrimary} />
        </IconButton>

        <IconButton
          onPress={onOpenSettings}
          accessibilityLabel="Settings"
          style={styles.actionButton}>
          <SettingsIcon size={22} color={ThemeColors.textPrimary} />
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
    marginBottom: 2,
    letterSpacing: 0.1,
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
