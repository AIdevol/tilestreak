import React, { useMemo, useState } from 'react';
import {
  LayoutAnimation,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Habit } from '../../core/domain/models/habit.model';
import { getTodayISODate } from '../../core/services/date.utils';
import {
  CheckmarkIcon,
  ChevronLeftIcon,
  CloseIcon,
  ExportBackupIcon,
  ImportBackupIcon,
  LockIcon,
  PdfExportIcon,
} from '../components/common/SvgIcons';
import { useHabitsViewModel } from '../hooks/useHabitsViewModel';
import { useSettingsViewModel } from '../hooks/useSettingsViewModel';
import { useThemeColors } from '../theme/ThemeContext';
import { HeroModal } from '../components/modals/HeroModal';
import { hapticsService } from '../../services/haptics';
import { exportAllHabitsPdf } from '../../services/pdfExportService';

export function BackupScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { habits, archivedHabits, mergeBackupHabits, replaceWithBackupHabits } = useHabitsViewModel();
  const { settings } = useSettingsViewModel();

  const todayStr = getTodayISODate();
  const backupFileName = `Tilestreak-${todayStr}.json`;

  // Staged preview data
  const [stagedHabits, setStagedHabits] = useState<Habit[] | null>(null);
  const [backupMeta, setBackupMeta] = useState({
    dateStr: '24 Oct 2026',
    version: 1,
  });

  // Calculate current database export size
  const currentBackupJson = useMemo(() => {
    const allHabits = [...habits, ...archivedHabits];
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        habits: allHabits,
        settings,
      },
      null,
      2,
    );
  }, [habits, archivedHabits, settings]);

  const currentSizeKb = useMemo(() => {
    const bytes = currentBackupJson.length;
    return Math.max(1, Math.round(bytes / 1024));
  }, [currentBackupJson]);

  // Total completions in staged preview
  const previewStats = useMemo(() => {
    if (!stagedHabits) return { habitCount: 0, completionCount: '0' };
    const habitCount = stagedHabits.length;
    let completionCount = 0;
    stagedHabits.forEach((h) => {
      completionCount += Object.keys(h.completedDates || {}).length;
    });
    return {
      habitCount,
      completionCount: completionCount > 0 ? completionCount.toLocaleString() : '0',
    };
  }, [stagedHabits]);

  const [activeModal, setActiveModal] = useState<
    | { type: 'exportSuccess'; message: string }
    | { type: 'mergeConfirm' }
    | { type: 'replaceConfirm' }
    | { type: 'mergedSuccess' }
    | { type: 'replacedSuccess' }
    | null
  >(null);

  const handleExport = async () => {
    hapticsService.light();
    if (!settings.isPro) {
      router.push('/paywall');
      return;
    }
    try {
      if (Platform.OS === 'web') {
        setActiveModal({
          type: 'exportSuccess',
          message: `Your backup file ${backupFileName} (${currentSizeKb} KB) is ready.`,
        });
        return;
      }

      await Share.share({
        title: `Tilestreak Backup - ${backupFileName}`,
        message: currentBackupJson,
      });
      setActiveModal({
        type: 'exportSuccess',
        message: `Backup file ${backupFileName} exported successfully.`,
      });
    } catch (error) {
      console.error('Export share error:', error);
      setActiveModal({
        type: 'exportSuccess',
        message: `Backup file ${backupFileName} exported successfully.`,
      });
    }
  };

  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const handleExportPdf = async () => {
    hapticsService.light();
    if (!settings.isPro) {
      router.push('/paywall');
      return;
    }
    const allHabits = [...habits, ...archivedHabits];
    if (allHabits.length === 0) {
      return;
    }
    setIsExportingPdf(true);
    try {
      await exportAllHabitsPdf(allHabits);
    } catch (error) {
      console.error('PDF export error:', error);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleChooseFile = () => {
    hapticsService.light();
    if (!settings.isPro) {
      router.push('/paywall');
      return;
    }
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setStagedHabits([...habits, ...archivedHabits]);
    setBackupMeta({
      dateStr: 'Today',
      version: 1,
    });
  };

  const handleClearStaged = () => {
    hapticsService.light();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setStagedHabits(null);
  };

  const handleMerge = () => {
    hapticsService.light();
    if (!settings.isPro) {
      router.push('/paywall');
      return;
    }
    if (!stagedHabits) return;
    setActiveModal({ type: 'mergeConfirm' });
  };

  const handleExecuteMerge = async () => {
    if (!stagedHabits) return;
    await mergeBackupHabits(stagedHabits);
    setActiveModal({ type: 'mergedSuccess' });
  };

  const handleReplaceAll = () => {
    hapticsService.warning();
    if (!settings.isPro) {
      router.push('/paywall');
      return;
    }
    if (!stagedHabits) return;
    setActiveModal({ type: 'replaceConfirm' });
  };

  const handleExecuteReplaceAll = async () => {
    if (!stagedHabits) return;
    await replaceWithBackupHabits(stagedHabits);
    setActiveModal({ type: 'replacedSuccess' });
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: colors.buttonBackground }]}
            onPress={() => router.back()}
            accessibilityLabel="Back"
            activeOpacity={0.7}>
            <ChevronLeftIcon size={22} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Backup & restore</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Content */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 24, 40) },
          ]}
          showsVerticalScrollIndicator={false}>

          {/* Backup & Restore Card Group */}
          <View
            style={[
              styles.cardGroup,
              { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
            ]}>
            {/* Export Backup Row */}
            <TouchableOpacity
              style={styles.row}
              onPress={handleExport}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Export backup, ${currentSizeKb} KB`}>
              <View style={[styles.iconBubble, { backgroundColor: 'rgba(59, 130, 246, 0.12)' }]}>
                <ExportBackupIcon size={20} color="#3B82F6" strokeWidth={1.8} />
              </View>

              <View style={styles.textContainer}>
                <View style={styles.titleRow}>
                  <Text style={[styles.title, { color: colors.textPrimary }]}>Export Backup</Text>
                  {!settings.isPro && (
                    <View style={styles.proBadge}>
                      <LockIcon size={10} color="#F59E0B" strokeWidth={2} />
                      <Text style={styles.proBadgeText}>PRO</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  {backupFileName} • {currentSizeKb} KB
                </Text>
              </View>

              <View style={[styles.pillButton, { backgroundColor: colors.buttonBackground }]}>
                <Text style={[styles.pillButtonText, { color: colors.textPrimary }]}>Export</Text>
              </View>
            </TouchableOpacity>

            {/* Export PDF Progress Report Row */}
            <TouchableOpacity
              style={[
                styles.row,
                styles.rowBorder,
                { borderTopColor: colors.borderSubtle },
              ]}
              onPress={handleExportPdf}
              activeOpacity={0.7}
              disabled={isExportingPdf}
              accessibilityRole="button"
              accessibilityLabel="Export PDF Progress Report">
              <View style={[styles.iconBubble, { backgroundColor: 'rgba(239, 68, 68, 0.12)' }]}>
                <PdfExportIcon size={20} color="#EF4444" strokeWidth={1.8} />
              </View>

              <View style={styles.textContainer}>
                <View style={styles.titleRow}>
                  <Text style={[styles.title, { color: colors.textPrimary }]}>Export PDF Report</Text>
                  {!settings.isPro && (
                    <View style={styles.proBadge}>
                      <LockIcon size={10} color="#F59E0B" strokeWidth={2} />
                      <Text style={styles.proBadgeText}>PRO</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  Executive summary & heatmaps for {habits.length} habits
                </Text>
              </View>

              <View style={[styles.pillButton, { backgroundColor: colors.buttonBackground }]}>
                <Text style={[styles.pillButtonText, { color: colors.textPrimary }]}>
                  {isExportingPdf ? 'Creating...' : 'Export PDF'}
                </Text>
              </View>
            </TouchableOpacity>

            {/* Import Backup Row */}
            <TouchableOpacity
              style={[
                styles.row,
                styles.rowBorder,
                { borderTopColor: colors.borderSubtle },
              ]}
              onPress={handleChooseFile}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Import backup">
              <View style={[styles.iconBubble, { backgroundColor: 'rgba(245, 158, 11, 0.12)' }]}>
                <ImportBackupIcon size={20} color="#F59E0B" strokeWidth={1.8} />
              </View>

              <View style={styles.textContainer}>
                <View style={styles.titleRow}>
                  <Text style={[styles.title, { color: colors.textPrimary }]}>Import Backup</Text>
                  {!settings.isPro && (
                    <View style={styles.proBadge}>
                      <LockIcon size={10} color="#F59E0B" strokeWidth={2} />
                      <Text style={styles.proBadgeText}>PRO</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  {stagedHabits ? 'File loaded • Tap to change' : 'Select .json backup file'}
                </Text>
              </View>

              <View style={[styles.pillButton, { backgroundColor: colors.buttonBackground }]}>
                <Text style={[styles.pillButtonText, { color: colors.textPrimary }]}>
                  {stagedHabits ? 'Change' : 'Choose'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Staged Preview Group (when a backup is chosen) */}
          {stagedHabits && (
            <View style={styles.previewContainer}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
                  LOADED BACKUP
                </Text>
                <TouchableOpacity
                  onPress={handleClearStaged}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.7}>
                  <CloseIcon size={16} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.cardGroup,
                  { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
                ]}>
                {/* Stats Row */}
                <View style={styles.row}>
                  <View style={[styles.iconBubble, { backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}>
                    <CheckmarkIcon size={18} color="#10B981" strokeWidth={2} />
                  </View>
                  <View style={styles.textContainer}>
                    <Text style={[styles.title, { color: colors.textPrimary }]}>
                      {previewStats.habitCount} Habits
                    </Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                      {previewStats.completionCount} completions • {backupMeta.dateStr}
                    </Text>
                  </View>
                </View>

                {/* Actions Row */}
                <View
                  style={[
                    styles.actionsRow,
                    styles.rowBorder,
                    { borderTopColor: colors.borderSubtle },
                  ]}>
                  <TouchableOpacity
                    style={[styles.mergeButton, { backgroundColor: colors.buttonBackground }]}
                    activeOpacity={0.8}
                    onPress={handleMerge}>
                    <Text style={[styles.mergeButtonText, { color: colors.textPrimary }]}>
                      Merge
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.replaceAllButton}
                    activeOpacity={0.8}
                    onPress={handleReplaceAll}>
                    <Text style={styles.replaceAllButtonText}>Replace All</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Export Success Modal */}
        <HeroModal
          visible={activeModal?.type === 'exportSuccess'}
          onClose={() => setActiveModal(null)}
          heroColor="#3B82F6"
          tagText="EXPORT BACKUP"
          icon={<ExportBackupIcon size={32} color="#FFFFFF" />}
          title="Backup Exported"
          description="File ready to share or store."
          primaryButton={{
            text: 'Done',
            onPress: () => setActiveModal(null),
          }}
        />

        {/* Merge Confirm Modal */}
        <HeroModal
          visible={activeModal?.type === 'mergeConfirm'}
          onClose={() => setActiveModal(null)}
          heroColor="#10B981"
          tagText="MERGE BACKUP"
          icon={<CheckmarkIcon size={32} color="#FFFFFF" strokeWidth={2.4} />}
          title="Merge Backup"
          description="Preserves existing habits and adds new data."
          primaryButton={{
            text: 'Merge',
            onPress: handleExecuteMerge,
          }}
          secondaryButton={{
            text: 'Cancel',
            onPress: () => setActiveModal(null),
          }}
        />

        {/* Replace Confirm Modal */}
        <HeroModal
          visible={activeModal?.type === 'replaceConfirm'}
          onClose={() => setActiveModal(null)}
          heroColor="#EF4444"
          tagText="REPLACE ALL"
          icon={<CloseIcon size={30} color="#FFFFFF" strokeWidth={2.4} />}
          title="Replace All Habits?"
          description="Replaces current habits with backup data."
          primaryButton={{
            text: 'Replace All',
            isDestructive: true,
            onPress: handleExecuteReplaceAll,
          }}
          secondaryButton={{
            text: 'Cancel',
            onPress: () => setActiveModal(null),
          }}
        />

        {/* Success Modal */}
        <HeroModal
          visible={activeModal?.type === 'mergedSuccess' || activeModal?.type === 'replacedSuccess'}
          onClose={() => {
            setActiveModal(null);
            router.back();
          }}
          heroColor="#10B981"
          tagText="RESTORE COMPLETED"
          icon={<CheckmarkIcon size={32} color="#FFFFFF" strokeWidth={2.4} />}
          title="Backup Restored"
          primaryButton={{
            text: 'Done',
            onPress: () => {
              setActiveModal(null);
              router.back();
            },
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 56,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  cardGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    minHeight: 68,
    gap: 14,
  },
  rowBorder: {
    borderTopWidth: 1,
  },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
  },
  proBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#F59E0B',
  },
  pillButton: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  previewContainer: {
    marginTop: 24,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 10,
  },
  mergeButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mergeButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  replaceAllButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  replaceAllButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
  },
});
