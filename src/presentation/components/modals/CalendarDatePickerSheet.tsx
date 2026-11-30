import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  formatToISODate,
  getTodayISODate,
  parseISODate,
} from '../../../core/services/date.utils';
import { ThemeColors } from '../../theme/colors';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
} from '../common/SvgIcons';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export interface CalendarDatePickerSheetProps {
  visible: boolean;
  selectedDate: string; // 'YYYY-MM-DD'
  accentColor?: string;
  onClose: () => void;
  onSelectDate: (dateStr: string) => void;
}

interface CalendarSheetInnerProps {
  initialDate: string;
  accentColor?: string;
  onClose: () => void;
  onSelectDate: (dateStr: string) => void;
}

function CalendarSheetInner({
  initialDate,
  accentColor = '#4CAF50',
  onClose,
  onSelectDate,
}: CalendarSheetInnerProps) {
  const insets = useSafeAreaInsets();
  const todayStr = useMemo(() => getTodayISODate(), []);

  const parsedInitial = useMemo(() => {
    try {
      return parseISODate(initialDate);
    } catch {
      return new Date();
    }
  }, [initialDate]);

  const [currentYear, setCurrentYear] = useState(parsedInitial.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(parsedInitial.getMonth());
  const [tempSelected, setTempSelected] = useState<string>(initialDate);

  // Month navigation
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentYear((y) => y - 1);
      setCurrentMonth(11);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentYear((y) => y + 1);
      setCurrentMonth(0);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // Calendar cells for currentMonth & currentYear
  const calendarGrid = useMemo(() => {
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayOfWeek = (new Date(currentYear, currentMonth, 1).getDay() + 6) % 7; // Monday=0 .. Sunday=6

    const cells: { dayNumber: number; dateStr: string; isBlank: boolean }[] = [];

    // Pre-month blanks
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ dayNumber: 0, dateStr: '', isBlank: true });
    }

    // Days in current month
    for (let day = 1; day <= daysInMonth; day++) {
      const monthStr = String(currentMonth + 1).padStart(2, '0');
      const dayStr = String(day).padStart(2, '0');
      const dateStr = `${currentYear}-${monthStr}-${dayStr}`;
      cells.push({ dayNumber: day, dateStr, isBlank: false });
    }

    return cells;
  }, [currentYear, currentMonth]);

  // Quick preset dates
  const handlePreset = (preset: 'today' | 'yesterday' | 'weekStart' | 'monthStart') => {
    const d = new Date();
    if (preset === 'today') {
      const str = formatToISODate(d);
      setTempSelected(str);
      setCurrentYear(d.getFullYear());
      setCurrentMonth(d.getMonth());
    } else if (preset === 'yesterday') {
      d.setDate(d.getDate() - 1);
      const str = formatToISODate(d);
      setTempSelected(str);
      setCurrentYear(d.getFullYear());
      setCurrentMonth(d.getMonth());
    } else if (preset === 'weekStart') {
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      d.setDate(diff);
      const str = formatToISODate(d);
      setTempSelected(str);
      setCurrentYear(d.getFullYear());
      setCurrentMonth(d.getMonth());
    } else if (preset === 'monthStart') {
      d.setDate(1);
      const str = formatToISODate(d);
      setTempSelected(str);
      setCurrentYear(d.getFullYear());
      setCurrentMonth(d.getMonth());
    }
  };

  const handleConfirm = () => {
    onSelectDate(tempSelected);
    onClose();
  };

  const formattedSelectedPreview = useMemo(() => {
    try {
      const d = parseISODate(tempSelected);
      return d.toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return tempSelected;
    }
  }, [tempSelected]);

  return (
    <View style={styles.sheetOverlay}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close date picker" />
      <View style={[styles.sheetContainer, { paddingBottom: Math.max(insets.bottom, 24) }]}>
        {/* Grab handle */}
        <View style={styles.grabHandle} />

        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerSubtitle}>Select start date</Text>
            <Text style={styles.headerTitle}>{formattedSelectedPreview}</Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={styles.closeButton}>
            <CloseIcon size={18} color="#F2F3F5" />
          </TouchableOpacity>
        </View>

        {/* Preset Chips */}
        <View style={styles.presetsRow}>
          <TouchableOpacity
            onPress={() => handlePreset('today')}
            style={[
              styles.presetChip,
              tempSelected === todayStr && { borderColor: accentColor, backgroundColor: 'rgba(255,255,255,0.08)' },
            ]}>
            <Text style={styles.presetChipText}>Today</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handlePreset('yesterday')}
            style={styles.presetChip}>
            <Text style={styles.presetChipText}>Yesterday</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handlePreset('weekStart')}
            style={styles.presetChip}>
            <Text style={styles.presetChipText}>This week</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handlePreset('monthStart')}
            style={styles.presetChip}>
            <Text style={styles.presetChipText}>1st of month</Text>
          </TouchableOpacity>
        </View>

        {/* Month Navigation */}
        <View style={styles.monthNavRow}>
          <TouchableOpacity
            onPress={handlePrevMonth}
            accessibilityLabel="Previous month"
            style={styles.navArrowButton}>
            <ChevronLeftIcon size={20} color="#F2F3F5" />
          </TouchableOpacity>
          <Text style={styles.monthYearText}>
            {MONTH_NAMES[currentMonth]} {currentYear}
          </Text>
          <TouchableOpacity
            onPress={handleNextMonth}
            accessibilityLabel="Next month"
            style={styles.navArrowButton}>
            <ChevronRightIcon size={20} color="#F2F3F5" />
          </TouchableOpacity>
        </View>

        {/* Weekday headers */}
        <View style={styles.weekdaysRow}>
          {WEEKDAYS.map((w, idx) => (
            <View key={`wd-${idx}`} style={styles.weekdayCell}>
              <Text style={styles.weekdayText}>{w}</Text>
            </View>
          ))}
        </View>

        {/* Day Cells Grid */}
        <View style={styles.daysGrid}>
          {calendarGrid.map((cell, idx) => {
            if (cell.isBlank) {
              return <View key={`blank-${idx}`} style={styles.dayCell} />;
            }

            const isSelected = cell.dateStr === tempSelected;
            const isToday = cell.dateStr === todayStr;

            return (
              <TouchableOpacity
                key={cell.dateStr}
                onPress={() => setTempSelected(cell.dateStr)}
                accessibilityRole="button"
                accessibilityLabel={cell.dateStr}
                style={styles.dayCell}>
                <View
                  style={[
                    styles.dayCircle,
                    isSelected && { backgroundColor: accentColor },
                    !isSelected && isToday && styles.todayOutline,
                  ]}>
                  <Text
                    style={[
                      styles.dayText,
                      isSelected && styles.dayTextSelected,
                      !isSelected && isToday && { color: accentColor, fontWeight: '700' },
                    ]}>
                    {cell.dayNumber}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtonsRow}>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            style={styles.cancelButton}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleConfirm}
            accessibilityRole="button"
            accessibilityLabel="Confirm date"
            style={[styles.confirmButton, { backgroundColor: '#F2F3F5' }]}>
            <Text style={styles.confirmButtonText}>Set Start Date</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export function CalendarDatePickerSheet({
  visible,
  selectedDate,
  accentColor,
  onClose,
  onSelectDate,
}: CalendarDatePickerSheetProps) {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <CalendarSheetInner
        key={selectedDate}
        initialDate={selectedDate}
        accentColor={accentColor}
        onClose={onClose}
        onSelectDate={onSelectDate}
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
    backgroundColor: ThemeColors.cardBackground,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderWidth: 1,
    borderColor: '#2F323A',
  },
  grabHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignSelf: 'center',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9A9EA8',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F2F3F5',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  presetChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#D4D7DE',
  },
  monthNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  navArrowButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthYearText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F2F3F5',
  },
  weekdaysRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 24,
  },
  weekdayText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7A7E89',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  dayCell: {
    width: '14.28%',
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayOutline: {
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#F2F3F5',
  },
  dayTextSelected: {
    color: '#0E0F12',
    fontWeight: '700',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#424652',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#9A9EA8',
  },
  confirmButton: {
    flex: 1.4,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0E0F12',
  },
});
