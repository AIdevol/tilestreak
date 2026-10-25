import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CloseIcon } from '../common/SvgIcons';

export interface DayNoteSheetProps {
  visible: boolean;
  dateStr: string;
  formattedDate: string;
  initialNote?: string;
  habitColor?: string;
  isDone?: boolean;
  onClose: () => void;
  onSave: (note: string, shouldMarkDone?: boolean) => void;
  onDelete: () => void;
}

export function DayNoteSheet(props: DayNoteSheetProps) {
  if (!props.visible) return null;

  return (
    <Modal
      visible={props.visible}
      transparent={true}
      animationType="fade"
      onRequestClose={props.onClose}>
      <DayNoteSheetInner
        key={`${props.dateStr}-${props.initialNote || ''}`}
        {...props}
      />
    </Modal>
  );
}

function DayNoteSheetInner({
  formattedDate,
  initialNote = '',
  habitColor = '#4CAF50',
  isDone = false,
  onClose,
  onSave,
  onDelete,
}: DayNoteSheetProps) {
  const insets = useSafeAreaInsets();
  const [noteText, setNoteText] = useState<string>(initialNote);

  const handleSavePress = () => {
    const trimmed = noteText.trim();

    // If day is not done and note is non-empty, prompt user to optionally mark done
    if (!isDone && trimmed.length > 0) {
      Alert.alert(
        'Mark as done?',
        'Would you also like to mark this day as completed?',
        [
          {
            text: 'Keep not done',
            style: 'cancel',
            onPress: () => {
              onSave(trimmed, false);
            },
          },
          {
            text: 'Mark done',
            style: 'default',
            onPress: () => {
              onSave(trimmed, true);
            },
          },
        ]
      );
    } else {
      onSave(trimmed);
    }
  };

  const handleDeletePress = () => {
    Alert.alert(
      'Delete note',
      'Are you sure you want to remove the note for this day?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: onDelete,
        },
      ]
    );
  };

  const hasExistingNote = Boolean(initialNote && initialNote.trim().length > 0);

  return (
      <Pressable style={styles.backdrop} onPress={onClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardAvoid}>
          <Pressable
            style={[
              styles.sheetContainer,
              { paddingBottom: Math.max(28, insets.bottom + 16) },
            ]}
            onPress={(e) => e.stopPropagation()}>
            {/* Grab Handle */}
            <View style={styles.handle} />

            {/* Header */}
            <View style={styles.header}>
              <View style={styles.titleColumn}>
                <Text style={styles.subtitle}>Day note</Text>
                <Text style={styles.title} numberOfLines={1}>
                  {formattedDate}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={onClose}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Close">
                <CloseIcon size={18} color="#F2F3F5" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            {/* Note Input */}
            <Text style={styles.inputLabel}>Note</Text>
            <TextInput
              style={[
                styles.textArea,
                { borderColor: habitColor },
              ]}
              value={noteText}
              onChangeText={setNoteText}
              placeholder="Finished chapter 6. Slower pace tonight but kept the streak alive."
              placeholderTextColor="#626672"
              multiline={true}
              numberOfLines={4}
              maxLength={280}
              textAlignVertical="top"
              autoFocus={true}
            />

            {/* Helper & Character Count Row */}
            <View style={styles.helperRow}>
              <Text style={styles.helperText}>
                Saving a note on an empty day asks to mark it done.
              </Text>
              <Text style={styles.counterText}>{noteText.length}/280</Text>
            </View>

            {/* Action Buttons: Delete note & Save */}
            <View style={styles.buttonRow}>
              {hasExistingNote ? (
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={handleDeletePress}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Delete note">
                  <Text style={styles.deleteButtonText}>Delete note</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={onClose}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel">
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSavePress}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Save">
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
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
    backgroundColor: '#1A1C21',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -12 },
        shadowOpacity: 0.5,
        shadowRadius: 40,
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
    backgroundColor: '#4A4E58',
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
    color: '#9A9EA8',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    color: '#F2F3F5',
    marginTop: 2,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2A2D34',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9A9EA8',
    marginBottom: 6,
  },
  textArea: {
    width: '100%',
    height: 132,
    borderRadius: 12,
    backgroundColor: '#0E0F12',
    borderWidth: 2,
    color: '#F2F3F5',
    fontSize: 16,
    lineHeight: 23,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  helperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  helperText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: '#9A9EA8',
    marginRight: 8,
  },
  counterText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9A9EA8',
  },
  buttonRow: {
    marginTop: 20,
    flexDirection: 'row',
    gap: 10,
  },
  deleteButton: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#FF5A5F',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    color: '#FF5A5F',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#626672',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#9A9EA8',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#F2F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#0E0F12',
    fontSize: 16,
    fontWeight: '600',
  },
});
