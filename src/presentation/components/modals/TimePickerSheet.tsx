import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CloseIcon } from '../common/SvgIcons';

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const HOURS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const MINUTES = ['00', '15', '30', '45'];

interface TimePickerSheetProps {
  visible: boolean;
  initialTime?: string; // "7:30"
  initialAmPm?: 'AM' | 'PM';
  initialDays?: number[]; // [1, 1, 1, 1, 1, 0, 0]
  habitColor?: string;
  onClose: () => void;
  onSave: (time: string, ampm: 'AM' | 'PM', days: number[]) => void;
}

type InnerProps = Omit<TimePickerSheetProps, 'visible'>;

function TimePickerSheetInner({
  initialTime = '7:30',
  initialAmPm = 'AM',
  initialDays = [1, 1, 1, 1, 1, 0, 0],
  habitColor = '#4CAF50',
  onClose,
  onSave,
}: InnerProps) {
  const insets = useSafeAreaInsets();

  const [initialHour, initialMinute] = initialTime.includes(':')
    ? initialTime.split(':')
    : ['7', '30'];

  const [selectedHour, setSelectedHour] = useState(initialHour || '7');
  const [selectedMinute, setSelectedMinute] = useState(initialMinute || '30');
  const [selectedAmPm, setSelectedAmPm] = useState<'AM' | 'PM'>(initialAmPm);
  const [selectedDays, setSelectedDays] = useState<number[]>(initialDays);

  const toggleDay = (index: number) => {
    setSelectedDays((prev) => {
      const next = [...prev];
      next[index] = next[index] === 1 ? 0 : 1;
      return next;
    });
  };

  const setEveryday = () => setSelectedDays([1, 1, 1, 1, 1, 1, 1]);
  const setWeekdays = () => setSelectedDays([1, 1, 1, 1, 1, 0, 0]);
  const setWeekends = () => setSelectedDays([0, 0, 0, 0, 0, 1, 1]);

  const handleSave = () => {
    const formatted = `${selectedHour}:${selectedMinute}`;
    onSave(formatted, selectedAmPm, selectedDays);
    onClose();
  };

  return (
    <View style={styles.sheetOverlay}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close time picker" />
      <View style={[styles.sheetContainer, { paddingBottom: Math.max(insets.bottom, 24) }]}>
        {/* Grab handle */}
        <View style={styles.grabHandle} />

        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerSubtitle}>Set time</Text>
            <Text style={styles.headerTitle}>Reminder Schedule</Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={styles.closeButton}>
            <CloseIcon size={18} color="#F2F3F5" />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Time Display Preview */}
          <View style={styles.timePreviewContainer}>
            <Text style={styles.timePreviewText}>
              {selectedHour}:{selectedMinute}
            </Text>
            <View style={styles.ampmToggleRow}>
              <TouchableOpacity
                onPress={() => setSelectedAmPm('AM')}
                style={[
                  styles.ampmChip,
                  selectedAmPm === 'AM' && { backgroundColor: habitColor },
                ]}>
                <Text
                  style={[
                    styles.ampmChipText,
                    selectedAmPm === 'AM' && { color: '#0E0F12', fontWeight: '700' },
                  ]}>
                  AM
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setSelectedAmPm('PM')}
                style={[
                  styles.ampmChip,
                  selectedAmPm === 'PM' && { backgroundColor: habitColor },
                ]}>
                <Text
                  style={[
                    styles.ampmChipText,
                    selectedAmPm === 'PM' && { color: '#0E0F12', fontWeight: '700' },
                  ]}>
                  PM
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Hour Picker */}
          <Text style={styles.sectionLabel}>HOUR</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {HOURS.map((h) => {
              const active = selectedHour === h;
              return (
                <TouchableOpacity
                  key={`h-${h}`}
                  onPress={() => setSelectedHour(h)}
                  style={[
                    styles.timeChoiceChip,
                    active && { backgroundColor: habitColor, borderColor: habitColor },
                  ]}>
                  <Text style={[styles.timeChoiceText, active && { color: '#0E0F12', fontWeight: '700' }]}>
                    {h}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Minute Picker */}
          <Text style={styles.sectionLabel}>MINUTE</Text>
          <View style={styles.minuteGrid}>
            {MINUTES.map((m) => {
              const active = selectedMinute === m;
              return (
                <TouchableOpacity
                  key={`m-${m}`}
                  onPress={() => setSelectedMinute(m)}
                  style={[
                    styles.minuteChip,
                    active && { backgroundColor: habitColor, borderColor: habitColor },
                  ]}>
                  <Text style={[styles.minuteText, active && { color: '#0E0F12', fontWeight: '700' }]}>
                    :{m}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Repeat Days */}
          <View style={styles.repeatHeaderRow}>
            <Text style={styles.sectionLabel}>REPEAT DAYS</Text>
            <View style={styles.presetButtonsRow}>
              <TouchableOpacity onPress={setEveryday} style={styles.presetButton}>
                <Text style={styles.presetButtonText}>Everyday</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={setWeekdays} style={styles.presetButton}>
                <Text style={styles.presetButtonText}>Weekdays</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={setWeekends} style={styles.presetButton}>
                <Text style={styles.presetButtonText}>Weekends</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 7 Day Chips */}
          <View style={styles.daysGrid}>
            {DAY_LETTERS.map((letter, idx) => {
              const on = selectedDays[idx] === 1;
              return (
                <TouchableOpacity
                  key={`day-${idx}`}
                  onPress={() => toggleDay(idx)}
                  accessibilityRole="button"
                  accessibilityLabel={DAY_NAMES[idx]}
                  style={styles.dayChipButton}>
                  <View
                    style={[
                      styles.dayChipCircle,
                      on
                        ? { backgroundColor: habitColor }
                        : { backgroundColor: 'rgba(255, 255, 255, 0.08)' },
                    ]}>
                    <Text style={[styles.dayChipText, { color: on ? '#0E0F12' : '#C4C7CF' }]}>
                      {letter}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {/* Buttons Row */}
        <View style={styles.actionButtonsRow}>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            style={styles.cancelButton}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleSave}
            accessibilityRole="button"
            accessibilityLabel="Save reminder"
            style={styles.saveButton}>
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export function TimePickerSheet({
  visible,
  initialTime,
  initialAmPm,
  initialDays,
  habitColor,
  onClose,
  onSave,
}: TimePickerSheetProps) {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TimePickerSheetInner
        key={`${initialTime}-${initialAmPm}-${JSON.stringify(initialDays)}`}
        initialTime={initialTime}
        initialAmPm={initialAmPm}
        initialDays={initialDays}
        habitColor={habitColor}
        onClose={onClose}
        onSave={onSave}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  sheetContainer: {
    backgroundColor: '#1A1C21',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    paddingHorizontal: 16,
    maxHeight: '85%',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 24,
  },
  grabHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#4A4E58',
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9A9EA8',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F2F3F5',
    lineHeight: 24,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2A2D34',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timePreviewContainer: {
    backgroundColor: '#0E0F12',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  timePreviewText: {
    fontSize: 40,
    fontWeight: '700',
    color: '#F2F3F5',
    letterSpacing: -1,
  },
  ampmToggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  ampmChip: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#2A2D34',
  },
  ampmChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9A9EA8',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#9A9EA8',
    marginBottom: 8,
    marginTop: 6,
  },
  chipRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  timeChoiceChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2A2D34',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  timeChoiceText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F2F3F5',
  },
  minuteGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  minuteChip: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#2A2D34',
    alignItems: 'center',
    justifyContent: 'center',
  },
  minuteText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F2F3F5',
  },
  repeatHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    marginTop: 6,
  },
  presetButtonsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  presetButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#2A2D34',
  },
  presetButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#C4C7CF',
  },
  daysGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
  },
  dayChipButton: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChipCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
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
    fontSize: 16,
    fontWeight: '600',
    color: '#9A9EA8',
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
    fontSize: 16,
    fontWeight: '600',
    color: '#0E0F12',
  },
});
