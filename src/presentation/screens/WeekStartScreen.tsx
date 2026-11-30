import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { WeekStartDay } from '../../core/domain/models/settings.model';
import {
  CalendarIcon,
  CheckmarkIcon,
  ChevronLeftIcon,
} from '../components/common/SvgIcons';
import { useSettingsViewModel } from '../hooks/useSettingsViewModel';
import { useStore } from '../../store/useStore';
import { useThemeColors } from '../theme/ThemeContext';
import { hapticsService } from '../../services/haptics';

interface WeekStartOptionItem {
  id: WeekStartDay;
  title: string;
  subtitle: string;
  iconColor: string;
}

const WEEK_START_OPTIONS: WeekStartOptionItem[] = [
  {
    id: 'Monday',
    title: 'Monday',
    subtitle: 'Standard worldwide',
    iconColor: '#3B82F6',
  },
  {
    id: 'Sunday',
    title: 'Sunday',
    subtitle: 'North America & Japan',
    iconColor: '#10B981',
  },
  {
    id: 'Saturday',
    title: 'Saturday',
    subtitle: 'Middle East & parts of Africa',
    iconColor: '#F59E0B',
  },
];

export function WeekStartScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { settings, setWeekStartsOn } = useSettingsViewModel();

  const currentSelection = settings.weekStartsOn || 'Monday';

  const handleSelect = (day: WeekStartDay) => {
    hapticsService.light();
    setWeekStartsOn(day);
    useStore.getState().setSetting('weekStart', day.toLowerCase() as any);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: colors.buttonBackground }]}
            onPress={() => router.back()}
            accessibilityLabel="Back to Settings"
            activeOpacity={0.7}>
            <ChevronLeftIcon size={22} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Week starts on</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Content */}
        <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          <View
            style={[
              styles.cardGroup,
              { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
            ]}>
            {WEEK_START_OPTIONS.map((item, index) => {
              const isSelected = currentSelection === item.id;
              const isFirst = index === 0;

              return (
                <Pressable
                  key={item.id}
                  style={({ pressed }) => [
                    styles.row,
                    !isFirst && [styles.rowBorder, { borderTopColor: colors.borderSubtle }],
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={() => handleSelect(item.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${item.title}, ${item.subtitle}`}>
                  {/* Icon bubble */}
                  <View style={[styles.iconBubble, { backgroundColor: colors.buttonBackground }]}>
                    <CalendarIcon size={20} color={item.iconColor} strokeWidth={2} />
                  </View>

                  {/* Texts */}
                  <View style={styles.textContainer}>
                    <Text style={[styles.title, { color: colors.textPrimary }]}>{item.title}</Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{item.subtitle}</Text>
                  </View>

                  {/* Radio Indicator */}
                  <View
                    style={[
                      styles.radioCircle,
                      { borderColor: isSelected ? '#4CAF50' : colors.borderInactive },
                      isSelected && styles.radioCircleSelected,
                    ]}>
                    {isSelected && <CheckmarkIcon size={14} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  cardGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    minHeight: 68,
  },
  rowBorder: {
    borderTopWidth: 1,
  },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 13,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  radioCircleSelected: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
});
