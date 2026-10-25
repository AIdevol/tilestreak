import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HabitIconType } from '../../../core/domain/models/habit.model';
import { CreateHabitDTO } from '../../../core/use-cases/create-habit.use-case';
import { HabitColorPalettes, ThemeColors } from '../../theme/colors';
import {
  ChevronRightIcon,
  CloseIcon,
  MinusIcon,
  PlusIcon,
  RenderHabitIcon,
} from '../common/SvgIcons';

interface AddHabitModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (dto: CreateHabitDTO) => void;
}

const AVAILABLE_ICONS: { icon: HabitIconType; label: string }[] = [
  { icon: 'book', label: 'Reading' },
  { icon: 'dumbbell', label: 'Workout' },
  { icon: 'moon', label: 'Sleep/Meditation' },
  { icon: 'water', label: 'Hydration' },
  { icon: 'code', label: 'Coding' },
  { icon: 'flame', label: 'Streak' },
  { icon: 'heart', label: 'Health' },
  { icon: 'zap', label: 'Energy' },
];

const REMINDER_OPTIONS = [
  { label: '1 reminder, 9:00 PM', value: '21:00' },
  { label: '1 reminder, 8:00 AM', value: '08:00' },
  { label: '1 reminder, 12:00 PM', value: '12:00' },
  { label: '1 reminder, 6:00 PM', value: '18:00' },
  { label: 'Off', value: undefined },
];

export function AddHabitModal({ visible, onClose, onSubmit }: AddHabitModalProps) {
  const [name, setName] = useState('Read 20 pages');
  const [description, setDescription] = useState('Before bed');
  const [selectedIcon, setSelectedIcon] = useState<HabitIconType>('book');
  const [selectedColor, setSelectedColor] = useState(HabitColorPalettes[0]);
  const [goalType, setGoalType] = useState<'Daily' | 'Weekly' | 'Monthly'>('Weekly');
  const [timesPerWeek, setTimesPerWeek] = useState(3);
  const [timesPerMonth, setTimesPerMonth] = useState(12);
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const [isNameFocused, setIsNameFocused] = useState(false);
  const [isDescFocused, setIsDescFocused] = useState(false);
  const [reminderIndex, setReminderIndex] = useState(0);

  // Formatted date e.g. "25 Oct 2026"
  const formattedStartDate = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const getSubtitleText = () => {
    if (goalType === 'Daily') return 'Daily, starts today';
    if (goalType === 'Weekly') return `${timesPerWeek} per week, starts today`;
    return `${timesPerMonth} per month, starts today`;
  };

  const handleSave = () => {
    if (!name.trim()) return;

    let frequency: CreateHabitDTO['frequency'];
    if (goalType === 'Daily') {
      frequency = { type: 'daily' };
    } else {
      frequency = {
        type: 'weekly',
        targetDaysPerWeek: goalType === 'Weekly' ? timesPerWeek : Math.ceil(timesPerMonth / 4),
      };
    }

    onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
      color: selectedColor.color,
      tintColor: selectedColor.tint,
      icon: selectedIcon,
      frequency,
      startDate: new Date().toISOString().split('T')[0],
      reminderTime: REMINDER_OPTIONS[reminderIndex].value,
    });

    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          {/* Top Header */}
          <View style={styles.topHeader}>
            <TouchableOpacity
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={styles.closeButton}>
              <CloseIcon size={20} color={ThemeColors.textPrimary} />
            </TouchableOpacity>

            <Text style={styles.headerTitle}>New habit</Text>

            <TouchableOpacity
              onPress={handleSave}
              disabled={!name.trim()}
              accessibilityRole="button"
              accessibilityLabel="Save habit"
              style={[
                styles.saveButton,
                !name.trim() && styles.saveButtonDisabled,
              ]}>
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* Live Preview Card */}
            <View style={styles.previewCard}>
              <View
                style={[
                  styles.previewIconCircle,
                  { backgroundColor: selectedColor.tint },
                ]}>
                <RenderHabitIcon
                  icon={selectedIcon}
                  size={22}
                  color={selectedColor.color}
                />
              </View>
              <View style={styles.previewTextCol}>
                <Text style={styles.previewName} numberOfLines={1}>
                  {name.trim() || 'Habit name'}
                </Text>
                <Text style={styles.previewSubtitle}>{getSubtitleText()}</Text>
              </View>
              <Text style={styles.previewBadge}>PREVIEW</Text>
            </View>

            {/* Name Input */}
            <View style={styles.inputSection}>
              <View style={styles.labelRow}>
                <Text style={styles.fieldLabel}>Name</Text>
                <Text style={styles.counterLabel}>{name.length}/40</Text>
              </View>
              <TextInput
                style={[
                  styles.input,
                  isNameFocused
                    ? { borderColor: selectedColor.color, borderWidth: 2 }
                    : { borderColor: '#2F323A', borderWidth: 1 },
                ]}
                value={name}
                onChangeText={setName}
                maxLength={40}
                placeholder="e.g. Read 20 pages"
                placeholderTextColor="#686C78"
                onFocus={() => setIsNameFocused(true)}
                onBlur={() => setIsNameFocused(false)}
              />
            </View>

            {/* Description Input (Optional) */}
            <View style={styles.inputSection}>
              <Text style={styles.fieldLabel}>Description (optional)</Text>
              <TextInput
                style={[
                  styles.input,
                  isDescFocused
                    ? { borderColor: selectedColor.color, borderWidth: 2 }
                    : { borderColor: '#2F323A', borderWidth: 1 },
                ]}
                value={description}
                onChangeText={setDescription}
                placeholder="Before bed"
                placeholderTextColor="#686C78"
                onFocus={() => setIsDescFocused(true)}
                onBlur={() => setIsDescFocused(false)}
              />
            </View>

            {/* Icon & Color Selector */}
            <View style={styles.iconAndColorRow}>
              {/* Icon Picker Trigger */}
              <View style={styles.iconCol}>
                <Text style={styles.fieldLabel}>Icon</Text>
                <TouchableOpacity
                  onPress={() => setIsIconPickerOpen((prev) => !prev)}
                  accessibilityRole="button"
                  accessibilityLabel="Choose icon"
                  style={[
                    styles.iconBigButton,
                    isIconPickerOpen && { borderColor: selectedColor.color },
                  ]}>
                  <RenderHabitIcon
                    icon={selectedIcon}
                    size={34}
                    color={selectedColor.color}
                  />
                </TouchableOpacity>
              </View>

              {/* Color Swatches Grid (6 cols x 2 rows) */}
              <View style={styles.colorCol}>
                <Text style={styles.fieldLabel}>Color</Text>
                <View style={styles.swatchesGrid}>
                  {HabitColorPalettes.map((swatch) => {
                    const isSelected = selectedColor.color === swatch.color;
                    return (
                      <TouchableOpacity
                        key={swatch.color}
                        onPress={() => setSelectedColor(swatch)}
                        accessibilityRole="button"
                        accessibilityLabel={swatch.name}
                        accessibilityState={{ selected: isSelected }}
                        style={styles.swatchTouchTarget}>
                        <View
                          style={[
                            styles.swatchRing,
                            isSelected && styles.swatchRingSelected,
                          ]}>
                          <View
                            style={[
                              styles.swatchDot,
                              { backgroundColor: swatch.color },
                            ]}
                          />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Inline Icon Drawer (when icon picker is expanded) */}
            {isIconPickerOpen && (
              <View style={styles.iconDrawer}>
                <Text style={styles.drawerLabel}>CHOOSE ICON</Text>
                <View style={styles.drawerIconsGrid}>
                  {AVAILABLE_ICONS.map((item) => {
                    const isSelected = selectedIcon === item.icon;
                    return (
                      <TouchableOpacity
                        key={item.icon}
                        onPress={() => {
                          setSelectedIcon(item.icon);
                          setIsIconPickerOpen(false);
                        }}
                        style={[
                          styles.drawerIconBadge,
                          isSelected && {
                            borderColor: selectedColor.color,
                            backgroundColor: selectedColor.tint,
                          },
                        ]}>
                        <RenderHabitIcon
                          icon={item.icon}
                          size={24}
                          color={isSelected ? selectedColor.color : ThemeColors.textPrimary}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Goal / Frequency Segmented Control */}
            <View style={styles.goalSection}>
              <Text style={styles.fieldLabel}>Goal</Text>
              <View style={styles.segmentedContainer}>
                {(['Daily', 'Weekly', 'Monthly'] as const).map((tab) => {
                  const isActive = goalType === tab;
                  return (
                    <TouchableOpacity
                      key={tab}
                      onPress={() => setGoalType(tab)}
                      style={[
                        styles.segmentTab,
                        isActive && styles.segmentTabActive,
                      ]}>
                      <Text
                        style={[
                          styles.segmentTabText,
                          isActive && styles.segmentTabTextActive,
                        ]}>
                        {tab}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Stepper Counter for Weekly / Monthly */}
              {goalType === 'Weekly' && (
                <View style={styles.stepperCard}>
                  <Text style={styles.stepperTitle}>Times per week</Text>
                  <View style={styles.stepperControls}>
                    <TouchableOpacity
                      onPress={() => setTimesPerWeek((p) => Math.max(1, p - 1))}
                      accessibilityLabel="Decrease times per week"
                      style={styles.stepButton}>
                      <MinusIcon size={18} color={ThemeColors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.stepValue}>{timesPerWeek}</Text>
                    <TouchableOpacity
                      onPress={() => setTimesPerWeek((p) => Math.min(7, p + 1))}
                      accessibilityLabel="Increase times per week"
                      style={styles.stepButton}>
                      <PlusIcon size={18} color={ThemeColors.textPrimary} strokeWidth={2.4} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {goalType === 'Monthly' && (
                <View style={styles.stepperCard}>
                  <Text style={styles.stepperTitle}>Times per month</Text>
                  <View style={styles.stepperControls}>
                    <TouchableOpacity
                      onPress={() => setTimesPerMonth((p) => Math.max(1, p - 1))}
                      accessibilityLabel="Decrease times per month"
                      style={styles.stepButton}>
                      <MinusIcon size={18} color={ThemeColors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.stepValue}>{timesPerMonth}</Text>
                    <TouchableOpacity
                      onPress={() => setTimesPerMonth((p) => Math.min(31, p + 1))}
                      accessibilityLabel="Increase times per month"
                      style={styles.stepButton}>
                      <PlusIcon size={18} color={ThemeColors.textPrimary} strokeWidth={2.4} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>

            {/* Options List: Start Date & Reminders */}
            <View style={styles.optionsList}>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.optionRow}>
                <Text style={styles.optionLabel}>Start date</Text>
                <View style={styles.optionValueRow}>
                  <Text style={styles.optionValueText}>{formattedStartDate}</Text>
                  <ChevronRightIcon size={18} color={ThemeColors.textSecondary} />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  setReminderIndex((prev) => (prev + 1) % REMINDER_OPTIONS.length)
                }
                accessibilityRole="button"
                accessibilityLabel="Change reminder"
                style={styles.optionRow}>
                <Text style={styles.optionLabel}>Reminders</Text>
                <View style={styles.optionValueRow}>
                  <Text style={styles.optionValueText}>
                    {REMINDER_OPTIONS[reminderIndex].label}
                  </Text>
                  <ChevronRightIcon size={18} color={ThemeColors.textSecondary} />
                </View>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ThemeColors.background,
  },
  container: {
    flex: 1,
    backgroundColor: ThemeColors.background,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
    paddingHorizontal: 16,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: ThemeColors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: ThemeColors.textPrimary,
  },
  saveButton: {
    height: 40,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: ThemeColors.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.4,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: ThemeColors.background,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 48,
  },
  previewCard: {
    marginTop: 16,
    backgroundColor: ThemeColors.cardBackground,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  previewIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  previewTextCol: {
    flex: 1,
    minWidth: 0,
  },
  previewName: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    color: ThemeColors.textPrimary,
  },
  previewSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: ThemeColors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  previewBadge: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    color: ThemeColors.textSecondary,
  },
  inputSection: {
    marginTop: 18,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: ThemeColors.textSecondary,
    marginBottom: 6,
  },
  counterLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: ThemeColors.textSecondary,
  },
  input: {
    width: '100%',
    height: 48,
    borderRadius: 12,
    backgroundColor: ThemeColors.cardBackground,
    color: ThemeColors.textPrimary,
    fontSize: 16,
    paddingHorizontal: 14,
  },
  iconAndColorRow: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
  },
  iconCol: {
    width: 82,
  },
  iconBigButton: {
    width: 82,
    height: 82,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2F323A',
    backgroundColor: ThemeColors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorCol: {
    flex: 1,
  },
  swatchesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  swatchTouchTarget: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchRing: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
  },
  swatchRingSelected: {
    borderColor: ThemeColors.textPrimary,
    backgroundColor: ThemeColors.background,
  },
  swatchDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  iconDrawer: {
    marginTop: 12,
    backgroundColor: ThemeColors.cardBackground,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2F323A',
  },
  drawerLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: ThemeColors.textSecondary,
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  drawerIconsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  drawerIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#2F323A',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#121316',
  },
  goalSection: {
    marginTop: 16,
  },
  segmentedContainer: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: ThemeColors.cardBackground,
    borderRadius: 12,
    padding: 4,
    height: 44,
  },
  segmentTab: {
    flex: 1,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  segmentTabActive: {
    backgroundColor: ThemeColors.textPrimary,
  },
  segmentTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#C4C7CF',
  },
  segmentTabTextActive: {
    color: ThemeColors.background,
  },
  stepperCard: {
    marginTop: 10,
    backgroundColor: ThemeColors.cardBackground,
    borderRadius: 12,
    height: 56,
    paddingLeft: 16,
    paddingRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperTitle: {
    fontSize: 15,
    color: ThemeColors.textPrimary,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2A2D34',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    minWidth: 28,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: ThemeColors.textPrimary,
  },
  optionsList: {
    marginTop: 16,
    flexDirection: 'column',
    gap: 8,
  },
  optionRow: {
    width: '100%',
    height: 52,
    borderRadius: 12,
    backgroundColor: ThemeColors.cardBackground,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  optionLabel: {
    fontSize: 15,
    color: ThemeColors.textPrimary,
  },
  optionValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  optionValueText: {
    color: ThemeColors.textSecondary,
    fontSize: 15,
  },
});
