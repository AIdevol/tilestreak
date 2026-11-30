import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CloseIcon } from '../common/SvgIcons';
import { useThemeColors } from '../../theme/ThemeContext';
import { hapticsService } from '../../../services/haptics';

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const HOURS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const MINUTES = ['00', '15', '30', '45'];
const SECONDS = ['00', '15', '30', '45'];

export interface TimePickerSheetProps {
  visible: boolean;
  initialTime?: string; // "7:30" or "21:00:15"
  initialAmPm?: 'AM' | 'PM';
  initialAmpm?: 'AM' | 'PM';
  initialSeconds?: number;
  initialDays?: number[]; // [1, 1, 1, 1, 1, 0, 0]
  habitColor?: string;
  onClose: () => void;
  onSave: (time: string, ampm: 'AM' | 'PM', days: number[], seconds?: number) => void;
  onTurnOff?: () => void;
}

type InnerProps = Omit<TimePickerSheetProps, 'visible'>;

function TimePickerSheetInner({
  initialTime = '7:30',
  initialAmPm = 'AM',
  initialAmpm,
  initialSeconds,
  initialDays = [1, 1, 1, 1, 1, 0, 0],
  habitColor = '#4CAF50',
  onClose,
  onSave,
  onTurnOff,
}: InnerProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const resolvedAmPm = initialAmpm || initialAmPm;

  const { defaultHour, defaultMinute, defaultSecond, defaultAmPm } = useMemo(() => {
    let rawHour = '7';
    let rawMinute = '30';
    let rawSecond = initialSeconds !== undefined ? String(initialSeconds).padStart(2, '0') : '00';
    let rawAmPm: 'AM' | 'PM' = resolvedAmPm;

    if (initialTime && initialTime.includes(':')) {
      const parts = initialTime.split(':');
      rawHour = parts[0] || '7';
      rawMinute = parts[1] || '00';
      if (parts[2]) {
        rawSecond = parts[2].padStart(2, '0');
      }
    }

    const numH = parseInt(rawHour, 10);
    if (!isNaN(numH)) {
      if (numH >= 12) {
        rawAmPm = 'PM';
        rawHour = numH === 12 ? '12' : String(numH - 12);
      } else if (numH === 0) {
        rawHour = '12';
        rawAmPm = 'AM';
      } else {
        rawHour = String(numH);
      }
    }

    return {
      defaultHour: rawHour,
      defaultMinute: rawMinute.padStart(2, '0'),
      defaultSecond: rawSecond.padStart(2, '0'),
      defaultAmPm: rawAmPm,
    };
  }, [initialTime, resolvedAmPm, initialSeconds]);

  const [selectedHour, setSelectedHour] = useState(defaultHour);
  const [selectedMinute, setSelectedMinute] = useState(defaultMinute);
  const [selectedSecond, setSelectedSecond] = useState(defaultSecond);
  const [selectedAmPm, setSelectedAmPm] = useState<'AM' | 'PM'>(defaultAmPm);
  const [selectedDays, setSelectedDays] = useState<number[]>(initialDays);
  const [activeInput, setActiveInput] = useState<'hour' | 'min' | 'sec' | null>(null);

  const toggleDay = (index: number) => {
    hapticsService.light();
    setSelectedDays((prev) => {
      const next = [...prev];
      next[index] = next[index] === 1 ? 0 : 1;
      return next;
    });
  };

  const setEveryday = () => {
    hapticsService.light();
    setSelectedDays([1, 1, 1, 1, 1, 1, 1]);
  };
  const setWeekdays = () => {
    hapticsService.light();
    setSelectedDays([1, 1, 1, 1, 1, 0, 0]);
  };
  const setWeekends = () => {
    hapticsService.light();
    setSelectedDays([0, 0, 0, 0, 0, 1, 1]);
  };

  /**
   * Sets the time to current time plus an offset in seconds for instant testing
   */
  const setQuickOffset = (offsetSeconds: number) => {
    hapticsService.medium();
    const target = new Date(Date.now() + offsetSeconds * 1000);
    let h = target.getHours();
    const m = target.getMinutes();
    const s = target.getSeconds();
    const ampm: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
    if (h >= 12) {
      h = h === 12 ? 12 : h - 12;
    } else if (h === 0) {
      h = 12;
    }
    setSelectedHour(String(h));
    setSelectedMinute(String(m).padStart(2, '0'));
    setSelectedSecond(String(s).padStart(2, '0'));
    setSelectedAmPm(ampm);
  };

  const handleSave = () => {
    hapticsService.medium();
    let hNum = parseInt(selectedHour, 10);
    if (isNaN(hNum) || hNum < 1) hNum = 12;
    if (hNum > 12) hNum = 12;

    let mNum = parseInt(selectedMinute, 10);
    if (isNaN(mNum) || mNum < 0) mNum = 0;
    if (mNum > 59) mNum = 59;

    let sNum = parseInt(selectedSecond, 10);
    if (isNaN(sNum) || sNum < 0) sNum = 0;
    if (sNum > 59) sNum = 59;

    const formattedTime = `${hNum}:${String(mNum).padStart(2, '0')}`;
    onSave(formattedTime, selectedAmPm, selectedDays, sNum);
    onClose();
  };

  return (
    <View style={styles.sheetOverlay}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close time picker" />
      <View
        style={[
          styles.sheetContainer,
          {
            backgroundColor: colors.cardBackground,
            paddingBottom: Math.max(insets.bottom, 24),
          },
        ]}>
        {/* Grab handle */}
        <View style={[styles.grabHandle, { backgroundColor: colors.borderInactive }]} />

        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>Set time</Text>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              Reminder Schedule
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={[styles.closeButton, { backgroundColor: colors.buttonBackground }]}>
            <CloseIcon size={18} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {/* Manual Input Display Container */}
          <View style={[styles.timePreviewContainer, { backgroundColor: colors.buttonBackground }]}>
            <View style={styles.timeInputsWrapper}>
              {/* Hour Input Box */}
              <View style={styles.timeInputCol}>
                <Text style={[styles.timeInputMiniLabel, { color: colors.textSecondary }]}>
                  HOUR
                </Text>
                <TextInput
                  style={[
                    styles.timeInputBox,
                    {
                      backgroundColor: colors.cardBackground,
                      color: colors.textPrimary,
                      borderColor: activeInput === 'hour' ? habitColor : colors.borderSubtle,
                    },
                  ]}
                  value={selectedHour}
                  onChangeText={(val) => {
                    const clean = val.replace(/[^\d]/g, '').slice(0, 2);
                    setSelectedHour(clean);
                  }}
                  onFocus={() => setActiveInput('hour')}
                  onBlur={() => {
                    setActiveInput(null);
                    let num = parseInt(selectedHour, 10);
                    if (isNaN(num) || num < 1) num = 12;
                    if (num > 12) num = 12;
                    setSelectedHour(String(num));
                  }}
                  keyboardType="number-pad"
                  maxLength={2}
                  selectTextOnFocus
                />
              </View>

              <Text style={[styles.timeColon, { color: colors.textSecondary }]}>:</Text>

              {/* Minute Input Box */}
              <View style={styles.timeInputCol}>
                <Text style={[styles.timeInputMiniLabel, { color: colors.textSecondary }]}>
                  MIN
                </Text>
                <TextInput
                  style={[
                    styles.timeInputBox,
                    {
                      backgroundColor: colors.cardBackground,
                      color: colors.textPrimary,
                      borderColor: activeInput === 'min' ? habitColor : colors.borderSubtle,
                    },
                  ]}
                  value={selectedMinute}
                  onChangeText={(val) => {
                    const clean = val.replace(/[^\d]/g, '').slice(0, 2);
                    setSelectedMinute(clean);
                  }}
                  onFocus={() => setActiveInput('min')}
                  onBlur={() => {
                    setActiveInput(null);
                    let num = parseInt(selectedMinute, 10);
                    if (isNaN(num) || num < 0) num = 0;
                    if (num > 59) num = 59;
                    setSelectedMinute(String(num).padStart(2, '0'));
                  }}
                  keyboardType="number-pad"
                  maxLength={2}
                  selectTextOnFocus
                />
              </View>

              <Text style={[styles.timeColon, { color: colors.textSecondary }]}>:</Text>

              {/* Second Input Box */}
              <View style={styles.timeInputCol}>
                <Text style={[styles.timeInputMiniLabel, { color: colors.textSecondary }]}>
                  SEC
                </Text>
                <TextInput
                  style={[
                    styles.timeInputBox,
                    {
                      backgroundColor: colors.cardBackground,
                      color: colors.textPrimary,
                      borderColor: activeInput === 'sec' ? habitColor : colors.borderSubtle,
                    },
                  ]}
                  value={selectedSecond}
                  onChangeText={(val) => {
                    const clean = val.replace(/[^\d]/g, '').slice(0, 2);
                    setSelectedSecond(clean);
                  }}
                  onFocus={() => setActiveInput('sec')}
                  onBlur={() => {
                    setActiveInput(null);
                    let num = parseInt(selectedSecond, 10);
                    if (isNaN(num) || num < 0) num = 0;
                    if (num > 59) num = 59;
                    setSelectedSecond(String(num).padStart(2, '0'));
                  }}
                  keyboardType="number-pad"
                  maxLength={2}
                  selectTextOnFocus
                />
              </View>

              {/* AM / PM Toggle */}
              <View style={styles.ampmVerticalToggle}>
                <TouchableOpacity
                  onPress={() => {
                    hapticsService.light();
                    setSelectedAmPm('AM');
                  }}
                  style={[
                    styles.ampmButton,
                    selectedAmPm === 'AM'
                      ? { backgroundColor: habitColor }
                      : { backgroundColor: colors.cardBackground },
                  ]}>
                  <Text
                    style={[
                      styles.ampmButtonText,
                      selectedAmPm === 'AM'
                        ? { color: '#0E0F12', fontWeight: '800' }
                        : { color: colors.textSecondary },
                    ]}>
                    AM
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    hapticsService.light();
                    setSelectedAmPm('PM');
                  }}
                  style={[
                    styles.ampmButton,
                    selectedAmPm === 'PM'
                      ? { backgroundColor: habitColor }
                      : { backgroundColor: colors.cardBackground },
                  ]}>
                  <Text
                    style={[
                      styles.ampmButtonText,
                      selectedAmPm === 'PM'
                        ? { color: '#0E0F12', fontWeight: '800' }
                        : { color: colors.textSecondary },
                    ]}>
                    PM
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Quick Test Presets row */}
            <View style={styles.quickTestRow}>
              <Text style={[styles.quickTestLabel, { color: colors.textSecondary }]}>
                ⚡ TEST TRIGGER:
              </Text>
              <TouchableOpacity
                onPress={() => setQuickOffset(15)}
                style={[
                  styles.quickTestChip,
                  { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
                ]}>
                <Text style={[styles.quickTestChipText, { color: habitColor }]}>+15s</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setQuickOffset(30)}
                style={[
                  styles.quickTestChip,
                  { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
                ]}>
                <Text style={[styles.quickTestChipText, { color: habitColor }]}>+30s</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setQuickOffset(60)}
                style={[
                  styles.quickTestChip,
                  { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
                ]}>
                <Text style={[styles.quickTestChipText, { color: habitColor }]}>+1m</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Hour Picker */}
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>SELECT HOUR</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {HOURS.map((h) => {
              const active = selectedHour === h;
              return (
                <TouchableOpacity
                  key={`h-${h}`}
                  onPress={() => {
                    hapticsService.light();
                    setSelectedHour(h);
                  }}
                  style={[
                    styles.timeChoiceChip,
                    { backgroundColor: colors.buttonBackground, borderColor: colors.borderSubtle },
                    active && { backgroundColor: habitColor, borderColor: habitColor },
                  ]}>
                  <Text
                    style={[
                      styles.timeChoiceText,
                      { color: colors.textPrimary },
                      active && { color: '#0E0F12', fontWeight: '700' },
                    ]}>
                    {h}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Minute Picker */}
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>MINUTE</Text>
          <View style={styles.minuteGrid}>
            {MINUTES.map((m) => {
              const active = selectedMinute === m;
              return (
                <TouchableOpacity
                  key={`m-${m}`}
                  onPress={() => {
                    hapticsService.light();
                    setSelectedMinute(m);
                  }}
                  style={[
                    styles.minuteChip,
                    { backgroundColor: colors.buttonBackground, borderColor: colors.borderSubtle },
                    active && { backgroundColor: habitColor, borderColor: habitColor },
                  ]}>
                  <Text
                    style={[
                      styles.minuteText,
                      { color: colors.textPrimary },
                      active && { color: '#0E0F12', fontWeight: '700' },
                    ]}>
                    :{m}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Seconds Picker */}
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>SECONDS</Text>
          <View style={styles.minuteGrid}>
            {SECONDS.map((s) => {
              const active = selectedSecond === s;
              return (
                <TouchableOpacity
                  key={`s-${s}`}
                  onPress={() => {
                    hapticsService.light();
                    setSelectedSecond(s);
                  }}
                  style={[
                    styles.minuteChip,
                    { backgroundColor: colors.buttonBackground, borderColor: colors.borderSubtle },
                    active && { backgroundColor: habitColor, borderColor: habitColor },
                  ]}>
                  <Text
                    style={[
                      styles.minuteText,
                      { color: colors.textPrimary },
                      active && { color: '#0E0F12', fontWeight: '700' },
                    ]}>
                    :{s}s
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Repeat Days */}
          <View style={styles.repeatHeaderRow}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>REPEAT DAYS</Text>
            <View style={styles.presetButtonsRow}>
              <TouchableOpacity
                onPress={setEveryday}
                style={[styles.presetButton, { backgroundColor: colors.buttonBackground }]}>
                <Text style={[styles.presetButtonText, { color: colors.textSecondary }]}>
                  Everyday
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={setWeekdays}
                style={[styles.presetButton, { backgroundColor: colors.buttonBackground }]}>
                <Text style={[styles.presetButtonText, { color: colors.textSecondary }]}>
                  Weekdays
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={setWeekends}
                style={[styles.presetButton, { backgroundColor: colors.buttonBackground }]}>
                <Text style={[styles.presetButtonText, { color: colors.textSecondary }]}>
                  Weekends
                </Text>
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
                        : { backgroundColor: colors.buttonBackground },
                    ]}>
                    <Text
                      style={[
                        styles.dayChipText,
                        { color: on ? '#0E0F12' : colors.textSecondary },
                      ]}>
                      {letter}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {/* Optional Turn Off Reminder */}
        {onTurnOff && (
          <TouchableOpacity
            onPress={() => {
              onTurnOff();
              onClose();
            }}
            accessibilityRole="button"
            accessibilityLabel="Turn off reminder"
            style={styles.turnOffButton}>
            <Text style={styles.turnOffButtonText}>Turn off reminder</Text>
          </TouchableOpacity>
        )}

        {/* Buttons Row */}
        <View style={styles.actionButtonsRow}>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            style={[styles.cancelButton, { backgroundColor: colors.buttonBackground }]}>
            <Text style={[styles.cancelButtonText, { color: colors.textPrimary }]}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleSave}
            accessibilityRole="button"
            accessibilityLabel="Save reminder"
            style={[styles.saveButton, { backgroundColor: colors.fabBackground }]}>
            <Text style={[styles.saveButtonText, { color: colors.fabIcon }]}>Save</Text>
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
  initialAmpm,
  initialSeconds,
  initialDays,
  habitColor,
  onClose,
  onSave,
  onTurnOff,
}: TimePickerSheetProps) {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TimePickerSheetInner
        key={`${initialTime}-${initialAmpm || initialAmPm}-${initialSeconds}-${JSON.stringify(initialDays)}`}
        initialTime={initialTime}
        initialAmPm={initialAmpm || initialAmPm}
        initialSeconds={initialSeconds}
        initialDays={initialDays}
        habitColor={habitColor}
        onClose={onClose}
        onSave={onSave}
        onTurnOff={onTurnOff}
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
    maxHeight: '88%',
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
    marginBottom: 14,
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
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  timeInputsWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  timeInputCol: {
    alignItems: 'center',
    gap: 4,
  },
  timeInputMiniLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  timeInputBox: {
    width: 58,
    height: 52,
    borderRadius: 12,
    borderWidth: 1.5,
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 0,
  },
  timeColon: {
    fontSize: 28,
    fontWeight: '700',
    paddingTop: 14,
  },
  ampmVerticalToggle: {
    flexDirection: 'column',
    gap: 4,
    marginLeft: 6,
    paddingTop: 14,
  },
  ampmButton: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ampmButtonText: {
    fontSize: 12,
  },
  quickTestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    width: '100%',
  },
  quickTestLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  quickTestChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickTestChipText: {
    fontSize: 12,
    fontWeight: '700',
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
    marginBottom: 12,
  },
  timeChoiceChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2A2D34',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    borderWidth: 1,
  },
  timeChoiceText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F2F3F5',
  },
  minuteGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  minuteChip: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#2A2D34',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  minuteText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F2F3F5',
  },
  repeatHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    marginTop: 4,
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
    marginTop: 14,
  },
  cancelButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#626672',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#9A9EA8',
  },
  saveButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F2F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0E0F12',
  },
  turnOffButton: {
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(244, 67, 54, 0.4)',
    backgroundColor: 'rgba(244, 67, 54, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  turnOffButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F44336',
  },
});
