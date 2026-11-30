import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckmarkIcon, CloseIcon, TrashIcon } from '../common/SvgIcons';
import { useThemeColors } from '../../theme/ThemeContext';
import { HeroModal } from './HeroModal';
import { hapticsService } from '../../../services/haptics';

interface DayNoteSheetProps {
  visible?: boolean;
  dateStr?: string;
  dateString?: string;
  formattedDate: string;
  habitColor: string;
  initialNote?: string;
  isDone?: boolean;
  onClose: () => void;
  onSave: (note: string, markDone?: boolean) => void;
  onDelete: () => void;
}

export function DayNoteSheet({
  visible = true,
  formattedDate,
  habitColor,
  initialNote = '',
  isDone = false,
  onClose,
  onSave,
  onDelete,
}: DayNoteSheetProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [noteText, setNoteText] = useState<string>(initialNote);
  const [isMarkDoneModalVisible, setIsMarkDoneModalVisible] = useState(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);

  if (!visible) return null;

  const handleSavePress = () => {
    hapticsService.light();
    const trimmed = noteText.trim();

    // If day is not done and note is non-empty, prompt user to optionally mark done
    if (!isDone && trimmed.length > 0) {
      setIsMarkDoneModalVisible(true);
    } else {
      onSave(trimmed);
    }
  };

  const handleDeletePress = () => {
    hapticsService.warning();
    setIsDeleteModalVisible(true);
  };

  const hasExistingNote = Boolean(initialNote && initialNote.trim().length > 0);

  return (
    <>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardAvoid}>
          <Pressable
            style={[
              styles.sheetContainer,
              {
                backgroundColor: colors.cardBackground,
                paddingBottom: Math.max(28, insets.bottom + 16),
              },
            ]}
            onPress={(e) => e.stopPropagation()}>
            {/* Grab Handle */}
            <View style={[styles.handle, { backgroundColor: colors.borderInactive }]} />

            {/* Header */}
            <View style={styles.header}>
              <View style={styles.titleColumn}>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Day note</Text>
                <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
                  {formattedDate}
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.closeButton, { backgroundColor: colors.buttonBackground }]}
                onPress={onClose}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Close">
                <CloseIcon size={18} color={colors.textPrimary} strokeWidth={2} />
              </TouchableOpacity>
            </View>

            {/* Note Input */}
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Note</Text>
            <TextInput
              style={[
                styles.textArea,
                {
                  backgroundColor: colors.buttonBackground,
                  borderColor: habitColor,
                  color: colors.textPrimary,
                },
              ]}
              value={noteText}
              onChangeText={setNoteText}
              placeholder="Finished chapter 6. Slower pace tonight but kept the streak alive."
              placeholderTextColor={colors.textMuted}
              multiline={true}
              numberOfLines={4}
              maxLength={280}
              textAlignVertical="top"
              autoFocus={true}
            />

            {/* Helper & Character Count Row */}
            <View style={styles.helperRow}>
              <Text style={[styles.helperText, { color: colors.textSecondary }]}>
                Saving a note on an empty day asks to mark it done.
              </Text>
              <Text style={[styles.counterText, { color: colors.textSecondary }]}>{noteText.length}/280</Text>
            </View>

            {/* Action Buttons: Delete note & Save */}
            <View style={styles.buttonRow}>
              {hasExistingNote ? (
                <TouchableOpacity
                  style={[styles.deleteButton, { backgroundColor: colors.buttonBackground }]}
                  onPress={handleDeletePress}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Delete note">
                  <Text style={styles.deleteButtonText}>Delete note</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.cancelButton, { backgroundColor: colors.buttonBackground }]}
                  onPress={onClose}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel">
                  <Text style={[styles.cancelButtonText, { color: colors.textPrimary }]}>Cancel</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.saveButton, { backgroundColor: colors.fabBackground }]}
                onPress={handleSavePress}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Save">
                <Text style={[styles.saveButtonText, { color: colors.fabIcon }]}>Save</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>

      {/* Mark As Done Prompt Hero Modal */}
      <HeroModal
        visible={isMarkDoneModalVisible}
        onClose={() => {
          setIsMarkDoneModalVisible(false);
          onSave(noteText.trim(), false);
        }}
        heroColor={habitColor}
        tagText="MARK COMPLETED"
        icon={<CheckmarkIcon size={34} color="#FFFFFF" strokeWidth={3} />}
        title="Mark as done?"
        description="Would you also like to mark this day as completed?"
        primaryButton={{
          text: 'Mark done',
          onPress: () => {
            setIsMarkDoneModalVisible(false);
            onSave(noteText.trim(), true);
          },
        }}
        secondaryButton={{
          text: 'Keep not done',
          onPress: () => {
            setIsMarkDoneModalVisible(false);
            onSave(noteText.trim(), false);
          },
        }}
      />

      {/* Delete Note Prompt Hero Modal */}
      <HeroModal
        visible={isDeleteModalVisible}
        onClose={() => setIsDeleteModalVisible(false)}
        heroColor="#EF4444"
        tagText="DELETE NOTE"
        icon={<TrashIcon size={32} color="#FFFFFF" strokeWidth={2} />}
        title="Delete note?"
        description="Remove the note for this day."
        primaryButton={{
          text: 'Delete',
          variant: 'danger',
          onPress: () => {
            setIsDeleteModalVisible(false);
            onDelete();
          },
        }}
        secondaryButton={{
          text: 'Cancel',
          onPress: () => setIsDeleteModalVisible(false),
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  keyboardAvoid: {
    width: '100%',
  },
  sheetContainer: {
    width: '100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -12 },
        shadowOpacity: 0.35,
        shadowRadius: 24,
      },
      android: {
        elevation: 24,
      },
    }),
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  titleColumn: {
    flex: 1,
    paddingRight: 12,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    marginTop: 2,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
  },
  textArea: {
    width: '100%',
    height: 132,
    borderRadius: 12,
    borderWidth: 2,
    fontSize: 16,
    lineHeight: 23,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  helperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  helperText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
    marginRight: 8,
  },
  counterText: {
    fontSize: 12,
    fontWeight: '500',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 18,
  },
  deleteButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FF5A5F',
  },
  cancelButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
