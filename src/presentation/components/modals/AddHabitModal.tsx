import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { HabitFrequencyType, HabitIconType } from '../../../core/domain/models/habit.model';
import { CreateHabitDTO } from '../../../core/use-cases/create-habit.use-case';
import { HabitColorPalettes, ThemeColors } from '../../theme/colors';
import { CloseIcon, RenderHabitIcon } from '../common/SvgIcons';

interface AddHabitModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (dto: CreateHabitDTO) => void;
}

const AVAILABLE_ICONS: HabitIconType[] = [
  'book',
  'dumbbell',
  'moon',
  'water',
  'code',
  'flame',
];

export function AddHabitModal({ visible, onClose, onSubmit }: AddHabitModalProps) {
  const [name, setName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState<HabitIconType>('book');
  const [selectedColor, setSelectedColor] = useState(HabitColorPalettes[0]);
  const [frequencyType, setFrequencyType] = useState<HabitFrequencyType>('daily');
  const [targetWeeklyDays, setTargetWeeklyDays] = useState(3);

  const handleSubmit = () => {
    if (!name.trim()) return;

    onSubmit({
      name: name.trim(),
      color: selectedColor.color,
      tintColor: selectedColor.tint,
      icon: selectedIcon,
      frequency:
        frequencyType === 'daily'
          ? { type: 'daily' }
          : { type: 'weekly', targetDaysPerWeek: targetWeeklyDays },
    });

    // Reset and close
    setName('');
    setSelectedIcon('book');
    setSelectedColor(HabitColorPalettes[0]);
    setFrequencyType('daily');
    setTargetWeeklyDays(3);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>New Habit</Text>
            <TouchableOpacity
              onPress={onClose}
              accessibilityLabel="Close"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <CloseIcon size={20} color={ThemeColors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Name Input */}
          <Text style={styles.label}>HABIT NAME</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Read 20 pages"
            placeholderTextColor="#60646C"
            autoFocus
          />

          {/* Frequency Type */}
          <Text style={styles.label}>FREQUENCY</Text>
          <View style={styles.pillRow}>
            <TouchableOpacity
              onPress={() => setFrequencyType('daily')}
              style={[
                styles.frequencyPill,
                frequencyType === 'daily' && styles.frequencyPillActive,
              ]}>
              <Text
                style={[
                  styles.frequencyPillText,
                  frequencyType === 'daily' && styles.frequencyPillTextActive,
                ]}>
                Every Day
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setFrequencyType('weekly')}
              style={[
                styles.frequencyPill,
                frequencyType === 'weekly' && styles.frequencyPillActive,
              ]}>
              <Text
                style={[
                  styles.frequencyPillText,
                  frequencyType === 'weekly' && styles.frequencyPillTextActive,
                ]}>
                Weekly Target
              </Text>
            </TouchableOpacity>
          </View>

          {frequencyType === 'weekly' && (
            <View style={styles.weeklyTargetRow}>
              <Text style={styles.secondaryLabel}>Days per week:</Text>
              <View style={styles.counterRow}>
                {[2, 3, 4, 5].map((count) => (
                  <TouchableOpacity
                    key={count}
                    onPress={() => setTargetWeeklyDays(count)}
                    style={[
                      styles.countBadge,
                      targetWeeklyDays === count && styles.countBadgeActive,
                    ]}>
                    <Text
                      style={[
                        styles.countText,
                        targetWeeklyDays === count && styles.countTextActive,
                      ]}>
                      {count}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Icon Picker */}
          <Text style={styles.label}>ICON</Text>
          <View style={styles.iconRow}>
            {AVAILABLE_ICONS.map((icon) => {
              const isSelected = selectedIcon === icon;
              return (
                <TouchableOpacity
                  key={icon}
                  onPress={() => setSelectedIcon(icon)}
                  style={[
                    styles.iconOption,
                    isSelected && {
                      backgroundColor: selectedColor.tint,
                      borderColor: selectedColor.color,
                      borderWidth: 2,
                    },
                  ]}>
                  <RenderHabitIcon
                    icon={icon}
                    size={22}
                    color={isSelected ? selectedColor.color : ThemeColors.textSecondary}
                  />
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Color Picker */}
          <Text style={styles.label}>COLOR</Text>
          <View style={styles.colorRow}>
            {HabitColorPalettes.map((item) => {
              const isSelected = selectedColor.color === item.color;
              return (
                <TouchableOpacity
                  key={item.color}
                  onPress={() => setSelectedColor(item)}
                  style={[
                    styles.colorDot,
                    { backgroundColor: item.color },
                    isSelected && styles.colorDotSelected,
                  ]}
                />
              );
            })}
          </View>

          {/* Create Button */}
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={!name.trim()}
            style={[
              styles.createButton,
              {
                backgroundColor: name.trim() ? selectedColor.color : '#30343C',
              },
            ]}>
            <Text
              style={[
                styles.createButtonText,
                { color: name.trim() ? '#0E0F12' : '#70747E' },
              ]}>
              Create Habit
            </Text>
          </TouchableOpacity>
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
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: ThemeColors.textSecondary,
    marginBottom: 8,
    marginTop: 14,
    letterSpacing: 0.6,
  },
  input: {
    backgroundColor: '#121316',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: ThemeColors.textPrimary,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#26282E',
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  frequencyPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#121316',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#26282E',
  },
  frequencyPillActive: {
    borderColor: ThemeColors.textPrimary,
    backgroundColor: '#262830',
  },
  frequencyPillText: {
    fontSize: 14,
    fontWeight: '500',
    color: ThemeColors.textSecondary,
  },
  frequencyPillTextActive: {
    color: ThemeColors.textPrimary,
    fontWeight: '600',
  },
  weeklyTargetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  secondaryLabel: {
    fontSize: 13,
    color: ThemeColors.textSecondary,
  },
  counterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  countBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#121316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeActive: {
    backgroundColor: ThemeColors.textPrimary,
  },
  countText: {
    color: ThemeColors.textSecondary,
    fontWeight: '600',
    fontSize: 13,
  },
  countTextActive: {
    color: '#0E0F12',
  },
  iconRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  iconOption: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#121316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  colorDotSelected: {
    borderWidth: 3,
    borderColor: ThemeColors.textPrimary,
  },
  createButton: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
