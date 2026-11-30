import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Habit, HabitIconType } from '../../../core/domain/models/habit.model';
import {
  getTodayISODate,
  parseISODate,
} from '../../../core/services/date.utils';
import { CreateHabitDTO } from '../../../core/use-cases/create-habit.use-case';
import { UpdateHabitDTO } from '../../../core/use-cases/update-habit.use-case';
import { HabitColorPalettes, ThemeColors } from '../../theme/colors';
import { useThemeColors } from '../../theme/ThemeContext';
import { useSettingsViewModel } from '../../hooks/useSettingsViewModel';
import {
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  MinusIcon,
  PlusIcon,
  RenderHabitIcon,
} from '../common/SvgIcons';
import { CalendarDatePickerSheet } from './CalendarDatePickerSheet';
import { IconPickerSheet } from './IconPickerSheet';
import { TimePickerSheet } from './TimePickerSheet';

interface AddHabitModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (dto: CreateHabitDTO) => void;
  habitToEdit?: Habit | null;
  onUpdate?: (dto: UpdateHabitDTO) => void;
}

export function AddHabitModal(props: AddHabitModalProps) {
  return (
    <Modal
      visible={props.visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={props.onClose}>
      {props.visible ? (
        <AddHabitFormContent
          key={props.habitToEdit?.id ?? 'create-new-habit'}
          {...props}
        />
      ) : null}
    </Modal>
  );
}

function AddHabitFormContent({
  onClose,
  onSubmit,
  habitToEdit,
  onUpdate,
}: AddHabitModalProps) {
  const colors = useThemeColors();
  const { settings } = useSettingsViewModel();
  const isEditing = Boolean(habitToEdit);
  const [name, setName] = useState(habitToEdit?.name ?? '');
  const [description, setDescription] = useState(habitToEdit?.description ?? '');
  const [selectedIcon, setSelectedIcon] = useState<HabitIconType>(habitToEdit?.icon ?? 'book');
  const [selectedColor, setSelectedColor] = useState(
    habitToEdit
      ? HabitColorPalettes.find((p) => p.color === habitToEdit.color) ?? HabitColorPalettes[0]
      : HabitColorPalettes[0],
  );
  const [goalType, setGoalType] = useState<'Daily' | 'Weekly' | 'Monthly'>(
    habitToEdit?.frequency.type === 'daily' ? 'Daily' : 'Weekly',
  );
  const [timesPerWeek, setTimesPerWeek] = useState(habitToEdit?.frequency.targetDaysPerWeek ?? 3);
  const [timesPerMonth, setTimesPerMonth] = useState(12);
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const [isNameFocused, setIsNameFocused] = useState(false);
  const [isDescFocused, setIsDescFocused] = useState(false);

  // Start Date state
  const [startDate, setStartDate] = useState<string>(
    habitToEdit?.startDate ?? getTodayISODate()
  );
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  // Reminders state
  const [reminderTime, setReminderTime] = useState<string | undefined>(
    habitToEdit?.reminderTime ?? '21:00'
  );
  const [reminderDays, setReminderDays] = useState<number[]>(
    habitToEdit?.reminders?.[0]?.days ?? [1, 1, 1, 1, 1, 1, 1]
  );
  const [isReminderPickerOpen, setIsReminderPickerOpen] = useState(false);

  // Focus Session state
  const [focusEnabled, setFocusEnabled] = useState(
    habitToEdit?.focusConfig?.enabled ?? false
  );
  const [focusMinutes, setFocusMinutes] = useState(
    habitToEdit?.focusConfig?.minutes ?? 60
  );
  const [focusAllowQuit, setFocusAllowQuit] = useState(
    habitToEdit?.focusConfig?.allowQuit ?? true
  );
  const [minMinutesForCredit, setMinMinutesForCredit] = useState<number | null>(
    habitToEdit?.focusConfig?.minMinutesForCredit ?? null
  );

  const formattedStartDate = useMemo(() => {
    try {
      const d = parseISODate(startDate);
      const todayStr = getTodayISODate();
      if (startDate === todayStr) {
        return `Today, ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
      }
      return d.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return startDate;
    }
  }, [startDate]);

  const formattedReminderText = useMemo(() => {
    if (!reminderTime) return 'Off';
    const parts = reminderTime.split(':');
    const hNum = parseInt(parts[0], 10);
    if (isNaN(hNum)) return reminderTime;
    const mStr = parts[1] || '00';
    const sNum = parts[2] ? parseInt(parts[2], 10) : 0;
    const sStr = sNum > 0 ? `:${String(sNum).padStart(2, '0')}` : '';
    const ampm = hNum >= 12 ? 'PM' : 'AM';
    const displayH = hNum === 0 ? 12 : hNum > 12 ? hNum - 12 : hNum;
    return `1 reminder, ${displayH}:${mStr}${sStr} ${ampm}`;
  }, [reminderTime]);

  const getSubtitleText = () => {
    const isStartToday = startDate === getTodayISODate();
    const startSuffix = isStartToday ? 'starts today' : `starts ${formattedStartDate}`;
    if (goalType === 'Daily') return `Daily, ${startSuffix}`;
    if (goalType === 'Weekly') return `${timesPerWeek} per week, ${startSuffix}`;
    return `${timesPerMonth} per month, ${startSuffix}`;
  };

  const handleSaveReminder = (
    time: string,
    ampm: 'AM' | 'PM',
    days: number[],
    seconds?: number
  ) => {
    const [hStr, mStr] = time.split(':');
    let hNum = parseInt(hStr, 10);
    if (ampm === 'PM' && hNum < 12) hNum += 12;
    if (ampm === 'AM' && hNum === 12) hNum = 0;
    const sNum = seconds !== undefined ? seconds : 0;
    const time24 = `${String(hNum).padStart(2, '0')}:${mStr || '00'}:${String(sNum).padStart(2, '0')}`;
    setReminderTime(time24);
    setReminderDays(days);
  };

  const handleTurnOffReminder = () => {
    setReminderTime(undefined);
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

    const focusConfig = focusEnabled && settings.isPro
      ? {
          enabled: true,
          minutes: focusMinutes,
          allowQuit: focusAllowQuit,
          quitDelaySeconds: 30,
          minMinutesForCredit,
        }
      : undefined;

    const reminders = reminderTime
      ? [
          {
            id: `rem_${Date.now()}`,
            time: (() => {
              const [h, m] = reminderTime.split(':');
              const hNum = parseInt(h, 10);
              const displayH = hNum === 0 ? 12 : hNum > 12 ? hNum - 12 : hNum;
              return `${displayH}:${m || '00'}`;
            })(),
            ampm: (parseInt(reminderTime.split(':')[0], 10) >= 12 ? 'PM' : 'AM') as 'AM' | 'PM',
            days: reminderDays,
            enabled: true,
            seconds: reminderTime.split(':')[2] ? parseInt(reminderTime.split(':')[2], 10) : 0,
          },
        ]
      : [];

    if (isEditing && habitToEdit && onUpdate) {
      onUpdate({
        id: habitToEdit.id,
        name: name.trim(),
        description: description.trim() || undefined,
        color: selectedColor.color,
        tintColor: selectedColor.tint,
        icon: selectedIcon,
        frequency,
        reminderTime,
        reminders,
        focusConfig,
      });
    } else {
      onSubmit({
        name: name.trim(),
        description: description.trim() || undefined,
        color: selectedColor.color,
        tintColor: selectedColor.tint,
        icon: selectedIcon,
        frequency,
        startDate,
        reminderTime,
        reminders,
        focusConfig,
      });
    }

    onClose();
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          {/* Top Header */}
          <View style={styles.topHeader}>
            <TouchableOpacity
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={[styles.closeButton, { backgroundColor: colors.buttonBackground }]}>
              <CloseIcon size={20} color={colors.textPrimary} />
            </TouchableOpacity>

            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>{isEditing ? 'Edit habit' : 'New habit'}</Text>

            <TouchableOpacity
              onPress={handleSave}
              disabled={!name.trim()}
              accessibilityRole="button"
              accessibilityLabel="Save habit"
              style={[
                styles.saveButton,
                { backgroundColor: colors.fabBackground },
                !name.trim() && styles.saveButtonDisabled,
              ]}>
              <Text style={[styles.saveButtonText, { color: colors.fabIcon }]}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* Live Preview Card */}
            <View style={[styles.previewCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle, borderWidth: 1 }]}>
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
                <Text style={[styles.previewName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {name.trim() || 'Habit name'}
                </Text>
                <Text style={[styles.previewSubtitle, { color: colors.textSecondary }]}>{getSubtitleText()}</Text>
              </View>
              <Text style={styles.previewBadge}>PREVIEW</Text>
            </View>

            {/* Name Input */}
            <View style={styles.inputSection}>
              <View style={styles.labelRow}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Name</Text>
                <Text style={[styles.counterLabel, { color: colors.textSecondary }]}>{name.length}/40</Text>
              </View>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.cardBackground, color: colors.textPrimary },
                  isNameFocused
                    ? { borderColor: selectedColor.color, borderWidth: 2 }
                    : { borderColor: colors.borderSubtle, borderWidth: 1 },
                ]}
                value={name}
                onChangeText={setName}
                maxLength={40}
                placeholder="e.g. Read 20 pages"
                placeholderTextColor={colors.textMuted}
                onFocus={() => setIsNameFocused(true)}
                onBlur={() => setIsNameFocused(false)}
              />
            </View>

            {/* Description Input (Optional) */}
            <View style={styles.inputSection}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Description (optional)</Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.cardBackground, color: colors.textPrimary },
                  isDescFocused
                    ? { borderColor: selectedColor.color, borderWidth: 2 }
                    : { borderColor: colors.borderSubtle, borderWidth: 1 },
                ]}
                value={description}
                onChangeText={setDescription}
                placeholder="Before bed"
                placeholderTextColor={colors.textMuted}
                onFocus={() => setIsDescFocused(true)}
                onBlur={() => setIsDescFocused(false)}
              />
            </View>

            {/* Icon & Color Selector */}
            <View style={styles.iconAndColorRow}>
              {/* Icon Picker Trigger */}
              <View style={styles.iconCol}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Icon</Text>
                <TouchableOpacity
                  onPress={() => setIsIconPickerOpen((prev) => !prev)}
                  accessibilityRole="button"
                  accessibilityLabel="Choose icon"
                  style={[
                    styles.iconBigButton,
                    { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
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

            {/* Goal / Frequency Segmented Control */}
            <View style={styles.goalSection}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Goal</Text>
              <View style={[styles.segmentedContainer, { backgroundColor: colors.buttonBackground }]}>
                {(['Daily', 'Weekly', 'Monthly'] as const).map((tab) => {
                  const isActive = goalType === tab;
                  return (
                    <TouchableOpacity
                      key={tab}
                      onPress={() => setGoalType(tab)}
                      style={[
                        styles.segmentTab,
                        isActive && [styles.segmentTabActive, { backgroundColor: colors.isDark ? '#F2F3F5' : '#121418' }],
                      ]}>
                      <Text
                        style={[
                          styles.segmentTabText,
                          { color: colors.textSecondary },
                          isActive && [styles.segmentTabTextActive, { color: colors.isDark ? '#0E0F12' : '#FFFFFF' }],
                        ]}>
                        {tab}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Stepper Counter for Weekly / Monthly */}
              {goalType === 'Weekly' && (
                <View style={[styles.stepperCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle, borderWidth: 1 }]}>
                  <Text style={[styles.stepperTitle, { color: colors.textPrimary }]}>Times per week</Text>
                  <View style={styles.stepperControls}>
                    <TouchableOpacity
                      onPress={() => setTimesPerWeek((p) => Math.max(1, p - 1))}
                      accessibilityLabel="Decrease times per week"
                      style={[styles.stepButton, { backgroundColor: colors.buttonBackground }]}>
                      <MinusIcon size={18} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={[styles.stepValue, { color: colors.textPrimary }]}>{timesPerWeek}</Text>
                    <TouchableOpacity
                      onPress={() => setTimesPerWeek((p) => Math.min(7, p + 1))}
                      accessibilityLabel="Increase times per week"
                      style={[styles.stepButton, { backgroundColor: colors.buttonBackground }]}>
                      <PlusIcon size={18} color={colors.textPrimary} strokeWidth={2.4} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {goalType === 'Monthly' && (
                <View style={[styles.stepperCard, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle, borderWidth: 1 }]}>
                  <Text style={[styles.stepperTitle, { color: colors.textPrimary }]}>Times per month</Text>
                  <View style={styles.stepperControls}>
                    <TouchableOpacity
                      onPress={() => setTimesPerMonth((p) => Math.max(1, p - 1))}
                      accessibilityLabel="Decrease times per month"
                      style={[styles.stepButton, { backgroundColor: colors.buttonBackground }]}>
                      <MinusIcon size={18} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={[styles.stepValue, { color: colors.textPrimary }]}>{timesPerMonth}</Text>
                    <TouchableOpacity
                      onPress={() => setTimesPerMonth((p) => Math.min(31, p + 1))}
                      accessibilityLabel="Increase times per month"
                      style={[styles.stepButton, { backgroundColor: colors.buttonBackground }]}>
                      <PlusIcon size={18} color={colors.textPrimary} strokeWidth={2.4} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>

            {/* Options List: Start Date & Reminders */}
            <View style={[styles.optionsList, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle, borderWidth: 1 }]}>
              <TouchableOpacity
                onPress={() => setIsDatePickerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Select start date"
                style={styles.optionRow}>
                <Text style={[styles.optionLabel, { color: colors.textPrimary }]}>Start date</Text>
                <View style={styles.optionValueRow}>
                  <Text style={[styles.optionValueText, { color: colors.textSecondary }]}>{formattedStartDate}</Text>
                  <ChevronRightIcon size={18} color={colors.textSecondary} />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setIsReminderPickerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Set reminder schedule"
                style={[styles.optionRow, { borderTopWidth: 1, borderTopColor: colors.borderSubtle }]}>
                <Text style={[styles.optionLabel, { color: colors.textPrimary }]}>Reminders</Text>
                <View style={styles.optionValueRow}>
                  <Text style={[styles.optionValueText, { color: colors.textSecondary }]}>{formattedReminderText}</Text>
                  <ChevronRightIcon size={18} color={colors.textSecondary} />
                </View>
              </TouchableOpacity>
            </View>

            {/* Focus Session Configuration */}
            <View style={[styles.focusSection, { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle, borderWidth: 1 }]}>
              <View style={styles.focusHeaderRow}>
                <View style={styles.focusTitleRow}>
                  <View
                    style={[
                      styles.focusIconWrap,
                      {
                        backgroundColor: focusEnabled ? selectedColor.tint : '#202227',
                      },
                    ]}>
                    <ClockIcon
                      size={18}
                      color={focusEnabled ? selectedColor.color : ThemeColors.textSecondary}
                    />
                  </View>
                  <TouchableOpacity
                    activeOpacity={settings.isPro ? 1 : 0.7}
                    onPress={() => {
                      if (!settings.isPro) router.push('/paywall');
                    }}>
                    <View style={styles.focusTitleBadgeRow}>
                      <Text style={[styles.focusTitle, { color: colors.textPrimary }]}>Focus session</Text>
                      <View style={[styles.proBadge, { backgroundColor: selectedColor.tint }]}>
                        <Text style={[styles.proBadgeText, { color: selectedColor.color }]}>PRO</Text>
                      </View>
                    </View>
                    <Text style={[styles.focusSubtitle, { color: colors.textSecondary }]}>
                      Timed session fills habit tile upon completion
                    </Text>
                  </TouchableOpacity>
                </View>
                <Switch
                  value={focusEnabled && settings.isPro}
                  onValueChange={(val) => {
                    if (val && !settings.isPro) {
                      router.push('/paywall');
                      return;
                    }
                    setFocusEnabled(val);
                  }}
                  trackColor={{ false: colors.buttonBackground, true: selectedColor.color }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {focusEnabled && (
                <View style={styles.focusDetails}>
                  <Text style={[styles.focusSubLabel, { color: colors.textSecondary }]}>Session length</Text>
                  <View style={styles.durationPresetsGrid}>
                    {[15, 25, 45, 60, 90, 120].map((mins) => {
                      const isSel = focusMinutes === mins;
                      return (
                        <TouchableOpacity
                          key={mins}
                          onPress={() => setFocusMinutes(mins)}
                          style={[
                            styles.durationPill,
                            { backgroundColor: colors.buttonBackground, borderColor: colors.borderSubtle },
                            isSel && {
                              borderColor: selectedColor.color,
                              backgroundColor: selectedColor.tint,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.durationPillText,
                              { color: colors.textSecondary },
                              isSel && { color: selectedColor.color, fontWeight: '700' },
                            ]}>
                            {mins < 60 ? `${mins}m` : mins === 60 ? '1h' : `${mins / 60}h`}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={styles.focusOptionRow}>
                    <View style={{ flex: 1, marginRight: 12 }}>
                      <Text style={styles.focusOptionTitle}>Allow quit early</Text>
                      <Text style={styles.focusOptionSub}>Requires 30-second wait barrier</Text>
                    </View>
                    <Switch
                      value={focusAllowQuit}
                      onValueChange={setFocusAllowQuit}
                      trackColor={{ false: '#262930', true: selectedColor.color }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  <View style={styles.focusOptionRow}>
                    <View style={{ flex: 1, marginRight: 12 }}>
                      <Text style={styles.focusOptionTitle}>Partial credit</Text>
                      <Text style={styles.focusOptionSub}>
                        {minMinutesForCredit
                          ? `Check tile if at least ${minMinutesForCredit}m completed`
                          : 'Must complete full session to fill tile'}
                      </Text>
                    </View>
                    <View style={styles.partialPills}>
                      {([null, Math.round(focusMinutes / 2)] as const).map((val) => {
                        const isSel = minMinutesForCredit === val;
                        return (
                          <TouchableOpacity
                            key={String(val)}
                            onPress={() => setMinMinutesForCredit(val)}
                            style={[
                              styles.partialPill,
                              isSel && {
                                borderColor: selectedColor.color,
                                backgroundColor: selectedColor.tint,
                              },
                            ]}>
                            <Text
                              style={[
                                styles.partialPillText,
                                isSel && { color: selectedColor.color, fontWeight: '700' },
                              ]}>
                              {val === null ? 'Full' : '50%'}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Calendar Date Picker Bottom Sheet Modal */}
          {isDatePickerOpen && (
            <CalendarDatePickerSheet
              visible={isDatePickerOpen}
              selectedDate={startDate}
              accentColor={selectedColor.color}
              onClose={() => setIsDatePickerOpen(false)}
              onSelectDate={(newDate) => setStartDate(newDate)}
            />
          )}

          {/* Time Picker Bottom Sheet for Reminders */}
          {isReminderPickerOpen && (
            <TimePickerSheet
              visible={isReminderPickerOpen}
              initialTime={reminderTime || '21:00'}
              initialSeconds={reminderTime?.split(':')[2] ? parseInt(reminderTime.split(':')[2], 10) : 0}
              initialDays={reminderDays}
              habitColor={selectedColor.color}
              onClose={() => setIsReminderPickerOpen(false)}
              onSave={handleSaveReminder}
              onTurnOff={handleTurnOffReminder}
            />
          )}

          {/* Icon Picker Bottom Sheet Modal */}
          {isIconPickerOpen && (
            <IconPickerSheet
              visible={isIconPickerOpen}
              selectedIcon={selectedIcon}
              accentColor={selectedColor.color}
              accentTint={selectedColor.tint}
              onSelectIcon={(icon) => setSelectedIcon(icon)}
              onClose={() => setIsIconPickerOpen(false)}
            />
          )}
        </View>
      </SafeAreaView>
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
  focusSection: {
    marginTop: 16,
    backgroundColor: ThemeColors.cardBackground,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#262930',
  },
  focusHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  focusTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 10,
  },
  focusIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusTitleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  focusTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: ThemeColors.textPrimary,
  },
  proBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  proBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  focusSubtitle: {
    fontSize: 12,
    color: ThemeColors.textSecondary,
    marginTop: 2,
  },
  focusDetails: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#252830',
  },
  focusSubLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8A8F9D',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  durationPresetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  durationPill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#1E2026',
    borderWidth: 1.5,
    borderColor: '#2A2D35',
  },
  durationPillText: {
    fontSize: 14,
    color: ThemeColors.textSecondary,
    fontWeight: '500',
  },
  focusOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#202228',
  },
  focusOptionTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: ThemeColors.textPrimary,
  },
  focusOptionSub: {
    fontSize: 12,
    color: ThemeColors.textSecondary,
    marginTop: 2,
  },
  partialPills: {
    flexDirection: 'row',
    gap: 6,
  },
  partialPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#1E2026',
    borderWidth: 1.5,
    borderColor: '#2A2D35',
  },
  partialPillText: {
    fontSize: 12,
    color: ThemeColors.textSecondary,
    fontWeight: '500',
  },
});
