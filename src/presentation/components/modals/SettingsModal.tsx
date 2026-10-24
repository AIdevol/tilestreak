import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ThemeColors } from '../../theme/colors';
import { CloseIcon } from '../common/SvgIcons';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  onResetDemoData: () => void;
  onClearAllHabits: () => void;
  onOpenReorder?: () => void;
}

export function SettingsModal({
  visible,
  onClose,
  onResetDemoData,
  onClearAllHabits,
  onOpenReorder,
}: SettingsModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <Text style={styles.title}>Settings</Text>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Close">
              <CloseIcon size={20} color={ThemeColors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>ABOUT</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>App</Text>
              <Text style={styles.infoValue}>Tilestreak Mobile</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Architecture</Text>
              <Text style={styles.infoValue}>Clean Architecture</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Version</Text>
              <Text style={styles.infoValue}>1.0.0</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>HABITS MANAGEMENT</Text>
            <TouchableOpacity
              onPress={() => {
                onClose();
                onOpenReorder?.();
              }}
              style={styles.reorderButton}>
              <Text style={styles.reorderButtonText}>Reorder Habits</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                onClearAllHabits();
                onClose();
              }}
              style={styles.dangerButton}>
              <Text style={styles.dangerButtonText}>Clear All Habits (Empty State)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                onResetDemoData();
                onClose();
              }}
              style={styles.resetButton}>
              <Text style={styles.resetButtonText}>Reset to Mockup Demo Habits</Text>
            </TouchableOpacity>
          </View>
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
  section: {
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: ThemeColors.textSecondary,
    marginBottom: 8,
    letterSpacing: 0.6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#21242C',
  },
  infoLabel: {
    fontSize: 14,
    color: ThemeColors.textSecondary,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: ThemeColors.textPrimary,
  },
  reorderButton: {
    marginTop: 10,
    backgroundColor: '#1E232B',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#303642',
  },
  reorderButtonText: {
    color: ThemeColors.textPrimary,
    fontWeight: '600',
    fontSize: 14,
  },
  dangerButton: {
    marginTop: 10,
    backgroundColor: 'rgba(244, 67, 54, 0.12)',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(244, 67, 54, 0.3)',
  },
  dangerButtonText: {
    color: '#EF5350',
    fontWeight: '600',
    fontSize: 14,
  },
  resetButton: {
    marginTop: 10,
    backgroundColor: '#262930',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#363942',
  },
  resetButtonText: {
    color: '#FF9800',
    fontWeight: '600',
    fontSize: 14,
  },
});
