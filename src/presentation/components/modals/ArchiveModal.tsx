import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Habit } from '../../../core/domain/models/habit.model';
import { ThemeColors } from '../../theme/colors';
import { CloseIcon, RenderHabitIcon } from '../common/SvgIcons';

interface ArchiveModalProps {
  visible: boolean;
  onClose: () => void;
  archivedHabits: Habit[];
  activeHabits: Habit[];
  onRestoreHabit: (habitId: string) => void;
  onArchiveHabit: (habitId: string) => void;
}

export function ArchiveModal({
  visible,
  onClose,
  archivedHabits,
  activeHabits,
  onRestoreHabit,
  onArchiveHabit,
}: ArchiveModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <Text style={styles.title}>Habit Archive</Text>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Close">
              <CloseIcon size={20} color={ThemeColors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollList} showsVerticalScrollIndicator={false}>
            {/* Archived section */}
            <Text style={styles.sectionTitle}>ARCHIVED HABITS ({archivedHabits.length})</Text>
            {archivedHabits.length === 0 ? (
              <Text style={styles.emptyText}>No archived habits yet.</Text>
            ) : (
              archivedHabits.map((habit) => (
                <View key={habit.id} style={styles.habitRow}>
                  <View style={[styles.iconBadge, { backgroundColor: habit.tintColor }]}>
                    <RenderHabitIcon icon={habit.icon} size={18} color={habit.color} />
                  </View>
                  <Text style={styles.habitName} numberOfLines={1}>
                    {habit.name}
                  </Text>
                  <TouchableOpacity
                    onPress={() => onRestoreHabit(habit.id)}
                    style={styles.restoreButton}>
                    <Text style={styles.restoreText}>Restore</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}

            {/* Active section for archiving */}
            <Text style={[styles.sectionTitle, { marginTop: 24 }]}>
              ACTIVE HABITS ({activeHabits.length})
            </Text>
            {activeHabits.map((habit) => (
              <View key={habit.id} style={styles.habitRow}>
                <View style={[styles.iconBadge, { backgroundColor: habit.tintColor }]}>
                  <RenderHabitIcon icon={habit.icon} size={18} color={habit.color} />
                </View>
                <Text style={styles.habitName} numberOfLines={1}>
                  {habit.name}
                </Text>
                <TouchableOpacity
                  onPress={() => onArchiveHabit(habit.id)}
                  style={styles.archiveActionButton}>
                  <Text style={styles.archiveActionText}>Archive</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '80%',
    backgroundColor: ThemeColors.cardBackground,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: ThemeColors.borderSubtle,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: ThemeColors.textPrimary,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: ThemeColors.textSecondary,
    marginBottom: 10,
    letterSpacing: 0.6,
  },
  scrollList: {
    maxHeight: 400,
  },
  emptyText: {
    fontSize: 13,
    color: '#60646C',
    fontStyle: 'italic',
    marginBottom: 12,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121316',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    gap: 10,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: ThemeColors.textPrimary,
  },
  restoreButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#262930',
  },
  restoreText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4CAF50',
  },
  archiveActionButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#262930',
  },
  archiveActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F44336',
  },
});
