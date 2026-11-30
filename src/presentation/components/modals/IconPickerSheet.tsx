import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HabitIconType } from '../../../core/domain/models/habit.model';
import { ThemeColors } from '../../theme/colors';
import { useThemeColors } from '../../theme/ThemeContext';
import { CloseIcon, RenderHabitIcon, SearchIcon } from '../common/SvgIcons';

export interface IconPickerSheetProps {
  visible: boolean;
  selectedIcon: HabitIconType;
  accentColor: string;
  accentTint: string;
  onSelectIcon: (icon: HabitIconType) => void;
  onClose: () => void;
}

interface SymbolItem {
  key: HabitIconType;
  label: string;
  keywords: string[];
}

export const BUILT_IN_SYMBOLS: SymbolItem[] = [
  { key: 'book', label: 'Book', keywords: ['reading', 'study', 'learn', 'education', 'pages'] },
  { key: 'dumbbell', label: 'Dumbbell', keywords: ['workout', 'gym', 'exercise', 'fitness', 'weights'] },
  { key: 'moon', label: 'Moon', keywords: ['sleep', 'night', 'meditation', 'rest', 'bed'] },
  { key: 'water', label: 'Water drop', keywords: ['hydration', 'drink', 'bottle', 'health', 'liquid'] },
  { key: 'star', label: 'Star', keywords: ['priority', 'favorite', 'rating', 'important', 'night'] },
  { key: 'bell', label: 'Bell', keywords: ['reminder', 'alert', 'notification', 'alarm', 'sound'] },
  { key: 'heart', label: 'Heart', keywords: ['health', 'love', 'cardio', 'wellness', 'life'] },
  { key: 'sun', label: 'Sun', keywords: ['morning', 'wake', 'daylight', 'energy', 'rise'] },
  { key: 'zap', label: 'Lightning', keywords: ['energy', 'speed', 'power', 'fast', 'charge'] },
  { key: 'leaf', label: 'Leaf', keywords: ['nature', 'green', 'plant', 'diet', 'eco', 'organic'] },
  { key: 'coffee', label: 'Coffee cup', keywords: ['coffee', 'tea', 'cafe', 'break', 'mug', 'caffeine'] },
  { key: 'pencil', label: 'Pencil', keywords: ['writing', 'notes', 'journal', 'draw', 'sketch'] },
  { key: 'smile', label: 'Smile', keywords: ['mood', 'happiness', 'gratitude', 'mental', 'happy'] },
  { key: 'clock', label: 'Clock', keywords: ['time', 'routine', 'pomodoro', 'schedule', 'hours'] },
  { key: 'target', label: 'Target', keywords: ['goal', 'focus', 'aim', 'precision', 'bullseye'] },
  { key: 'flag', label: 'Flag', keywords: ['milestone', 'finish', 'race', 'banner', 'objective'] },
  { key: 'checkCircle', label: 'Check circle', keywords: ['done', 'complete', 'task', 'checkmark', 'finish'] },
  { key: 'calendar', label: 'Calendar', keywords: ['date', 'daily', 'schedule', 'planning', 'month'] },
  { key: 'lock', label: 'Lock', keywords: ['security', 'privacy', 'discipline', 'safe', 'protect'] },
  { key: 'code', label: 'Code', keywords: ['programming', 'developer', 'software', 'tech', 'coding'] },
  { key: 'flame', label: 'Flame', keywords: ['streak', 'fire', 'burn', 'calories', 'hot'] },
  { key: 'music', label: 'Music', keywords: ['audio', 'listen', 'song', 'instrument', 'headphones'] },
  { key: 'camera', label: 'Camera', keywords: ['photo', 'vlog', 'picture', 'memory', 'art'] },
  { key: 'trophy', label: 'Trophy', keywords: ['win', 'award', 'victory', 'champion', 'success'] },
  { key: 'globe', label: 'Globe', keywords: ['language', 'world', 'travel', 'international', 'earth'] },
  { key: 'shield', label: 'Shield', keywords: ['protect', 'defense', 'safety', 'guard', 'habit'] },
  { key: 'mapPin', label: 'Map pin', keywords: ['location', 'outdoor', 'walk', 'run', 'place'] },
  { key: 'apple', label: 'Apple', keywords: ['nutrition', 'healthy', 'food', 'fruit', 'snack'] },
  { key: 'briefcase', label: 'Briefcase', keywords: ['work', 'job', 'business', 'office', 'career'] },
  { key: 'sparkles', label: 'Sparkles', keywords: ['clean', 'shine', 'magic', 'fresh', 'tidy'] },
  { key: 'bike', label: 'Bike', keywords: ['cycling', 'commute', 'bicycle', 'ride', 'wheels'] },
  { key: 'run', label: 'Run', keywords: ['running', 'jogging', 'marathon', 'sprint', 'cardio'] },
  { key: 'medal', label: 'Medal', keywords: ['prize', 'first', 'honor', 'achievement', 'podium'] },
  { key: 'compass', label: 'Compass', keywords: ['direction', 'mindset', 'explore', 'navigation', 'guide'] },
  { key: 'gift', label: 'Gift', keywords: ['reward', 'kindness', 'charity', 'present', 'box'] },
  { key: 'eye', label: 'Eye', keywords: ['vision', 'mindfulness', 'observation', 'screen', 'look'] },
  { key: 'headphones', label: 'Headphones', keywords: ['podcast', 'listening', 'music', 'beats', 'audio'] },
  { key: 'bookmark', label: 'Bookmark', keywords: ['reading', 'saved', 'favorite', 'chapter', 'page'] },
  { key: 'feather', label: 'Feather', keywords: ['writing', 'light', 'gentle', 'peace', 'quill'] },
  { key: 'sliders', label: 'Sliders', keywords: ['settings', 'tune', 'balance', 'control', 'adjust'] },
];

interface EmojiItem {
  emoji: string;
  keywords: string[];
}

export const POPULAR_EMOJIS: EmojiItem[] = [
  { emoji: '📚', keywords: ['book', 'read', 'study', 'learn'] },
  { emoji: '🏃', keywords: ['run', 'cardio', 'jog', 'sprint'] },
  { emoji: '🏋️', keywords: ['gym', 'workout', 'weights', 'lift'] },
  { emoji: '🧘', keywords: ['meditate', 'yoga', 'peace', 'calm'] },
  { emoji: '💧', keywords: ['water', 'hydrate', 'drink'] },
  { emoji: '⭐️', keywords: ['star', 'favorite', 'top', 'best'] },
  { emoji: '🔥', keywords: ['fire', 'streak', 'flame', 'hot'] },
  { emoji: '🍎', keywords: ['apple', 'healthy', 'fruit', 'diet'] },
  { emoji: '🥑', keywords: ['avocado', 'healthy', 'food', 'nutrition'] },
  { emoji: '☕️', keywords: ['coffee', 'caffeine', 'morning', 'drink'] },
  { emoji: '🍵', keywords: ['tea', 'green tea', 'calm', 'drink'] },
  { emoji: '🥗', keywords: ['salad', 'vegetables', 'healthy', 'diet'] },
  { emoji: '🥦', keywords: ['broccoli', 'greens', 'diet', 'nutrition'] },
  { emoji: '🚴', keywords: ['cycling', 'bike', 'ride', 'commute'] },
  { emoji: '🏊', keywords: ['swimming', 'pool', 'water', 'swim'] },
  { emoji: '🚶', keywords: ['walk', 'steps', 'stroll', 'movement'] },
  { emoji: '🧗', keywords: ['climb', 'bouldering', 'rock', 'hiking'] },
  { emoji: '🥊', keywords: ['boxing', 'fight', 'sparring', 'punch'] },
  { emoji: '🥋', keywords: ['martial arts', 'judo', 'karate', 'bjj'] },
  { emoji: '⚽️', keywords: ['soccer', 'football', 'ball', 'play'] },
  { emoji: '🏀', keywords: ['basketball', 'hoop', 'court', 'sport'] },
  { emoji: '🎾', keywords: ['tennis', 'racket', 'court', 'sport'] },
  { emoji: '✏️', keywords: ['write', 'journal', 'pencil', 'diary'] },
  { emoji: '📝', keywords: ['memo', 'notes', 'write', 'planning'] },
  { emoji: '💻', keywords: ['code', 'work', 'laptop', 'computer'] },
  { emoji: '🧠', keywords: ['brain', 'mind', 'memory', 'learn'] },
  { emoji: '💡', keywords: ['idea', 'creative', 'light', 'thinking'] },
  { emoji: '🎨', keywords: ['art', 'paint', 'draw', 'creative'] },
  { emoji: '🎵', keywords: ['music', 'song', 'listen', 'play'] },
  { emoji: '🎹', keywords: ['piano', 'music', 'practice', 'instrument'] },
  { emoji: '💤', keywords: ['sleep', 'nap', 'rest', 'bedtime'] },
  { emoji: '🛌', keywords: ['bed', 'sleep', 'morning', 'rest'] },
  { emoji: '☀️', keywords: ['sun', 'morning', 'wakeup', 'daylight'] },
  { emoji: '🌙', keywords: ['moon', 'night', 'dark', 'evening'] },
  { emoji: '⚡️', keywords: ['energy', 'lightning', 'fast', 'power'] },
  { emoji: '🏆', keywords: ['trophy', 'win', 'champion', 'first'] },
  { emoji: '🎯', keywords: ['target', 'goal', 'focus', 'bullseye'] },
  { emoji: '🥇', keywords: ['medal', 'first', 'gold', 'winner'] },
  { emoji: '🚀', keywords: ['rocket', 'launch', 'growth', 'fast'] },
  { emoji: '💎', keywords: ['diamond', 'value', 'precious', 'gem'] },
  { emoji: '⏰', keywords: ['clock', 'alarm', 'time', 'routine'] },
  { emoji: '📅', keywords: ['calendar', 'date', 'schedule', 'planning'] },
  { emoji: '🔔', keywords: ['bell', 'reminder', 'alert', 'notify'] },
  { emoji: '❤️', keywords: ['heart', 'love', 'health', 'vitality'] },
  { emoji: '🪴', keywords: ['plant', 'gardening', 'nature', 'grow'] },
  { emoji: '💰', keywords: ['money', 'save', 'finance', 'budget'] },
  { emoji: '🚿', keywords: ['shower', 'clean', 'hygiene', 'bath'] },
  { emoji: '🪥', keywords: ['toothbrush', 'brush', 'teeth', 'hygiene'] },
  { emoji: '🧹', keywords: ['clean', 'tidy', 'sweep', 'chores'] },
  { emoji: '🐕', keywords: ['dog', 'walk', 'pet', 'walk dog'] },
  { emoji: '🐈', keywords: ['cat', 'pet', 'feed cat'] },
  { emoji: '🎧', keywords: ['headphones', 'podcast', 'audiobook', 'listen'] },
  { emoji: '✈️', keywords: ['travel', 'flight', 'trip', 'explore'] },
  { emoji: '🚗', keywords: ['drive', 'car', 'commute', 'trip'] },
];

export function IconPickerSheet({
  visible,
  selectedIcon,
  accentColor,
  accentTint,
  onSelectIcon,
  onClose,
}: IconPickerSheetProps) {
  const colors = useThemeColors();
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<'Symbols' | 'Emoji'>('Symbols');
  const [searchQuery, setSearchQuery] = useState('');
  const [tempSelected, setTempSelected] = useState<HabitIconType>(selectedIcon);

  // 6 columns with 10px gap: 5 gaps of 10 = 50px
  const horizontalPadding = 16;
  const numColumns = 6;
  const gap = 10;
  const totalGaps = (numColumns - 1) * gap;
  const availableWidth = windowWidth - horizontalPadding * 2;
  const itemSize = Math.floor((availableWidth - totalGaps) / numColumns);

  // Filter symbols based on search query
  const filteredSymbols = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return BUILT_IN_SYMBOLS;
    return BUILT_IN_SYMBOLS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q)),
    );
  }, [searchQuery]);

  // Filter emojis based on search query
  const filteredEmojis = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return POPULAR_EMOJIS;
    return POPULAR_EMOJIS.filter(
      (item) =>
        item.emoji.includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q)),
    );
  }, [searchQuery]);

  const handleUseIcon = () => {
    onSelectIcon(tempSelected);
    onClose();
  };

  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      {/* Dimmed backdrop */}
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityLabel="Close icon picker"
      />

      {/* Bottom Sheet Container */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.sheetContainer, { backgroundColor: colors.cardBackground, paddingBottom: Math.max(insets.bottom, 16) }]}>
        {/* Top Grab Handle */}
        <View style={[styles.grabHandle, { backgroundColor: colors.borderInactive }]} />

        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Choose icon</Text>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={[styles.closeButton, { backgroundColor: colors.buttonBackground }]}>
            <CloseIcon size={18} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Tabs: Symbols vs Emoji */}
        <View style={[styles.tabContainer, { backgroundColor: colors.buttonBackground }]}>
          <TouchableOpacity
            onPress={() => setActiveTab('Symbols')}
            style={[
              styles.tabButton,
              activeTab === 'Symbols' && [styles.tabButtonActive, { backgroundColor: colors.isDark ? '#F2F3F5' : '#121418' }],
            ]}>
            <Text
              style={[
                styles.tabText,
                { color: colors.textSecondary },
                activeTab === 'Symbols' && { color: colors.isDark ? '#0E0F12' : '#FFFFFF' },
              ]}>
              Symbols
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('Emoji')}
            style={[
              styles.tabButton,
              activeTab === 'Emoji' && [styles.tabButtonActive, { backgroundColor: colors.isDark ? '#F2F3F5' : '#121418' }],
            ]}>
            <Text
              style={[
                styles.tabText,
                { color: colors.textSecondary },
                activeTab === 'Emoji' && { color: colors.isDark ? '#0E0F12' : '#FFFFFF' },
              ]}>
              Emoji
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchWrapper}>
          <View style={styles.searchIconPos}>
            <SearchIcon size={18} color={colors.textSecondary} />
          </View>
          <TextInput
            style={[styles.searchInput, { backgroundColor: colors.buttonBackground, borderColor: colors.borderSubtle, color: colors.textPrimary }]}
            placeholder={activeTab === 'Symbols' ? 'Search symbols' : 'Search emoji'}
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
        </View>

        {/* 6-column Grid Content */}
        <ScrollView
          style={styles.gridScrollView}
          contentContainerStyle={styles.gridContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <View style={styles.grid}>
            {activeTab === 'Symbols' ? (
              filteredSymbols.length > 0 ? (
                filteredSymbols.map((item) => {
                  const isSelected = tempSelected === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      onPress={() => setTempSelected(item.key)}
                      accessibilityRole="button"
                      accessibilityLabel={item.label}
                      accessibilityState={{ selected: isSelected }}
                      style={[
                        styles.iconCell,
                        { width: itemSize, height: itemSize },
                        isSelected
                          ? {
                              borderColor: accentColor,
                              backgroundColor: accentTint,
                              borderWidth: 2,
                            }
                          : styles.iconCellDefault,
                      ]}>
                      <RenderHabitIcon
                        icon={item.key}
                        size={24}
                        color={isSelected ? accentColor : colors.textPrimary}
                      />
                    </TouchableOpacity>
                  );
                })
              ) : (
                <View style={styles.emptyContainer}>
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{`No symbols found for "${searchQuery}"`}</Text>
                </View>
              )
            ) : filteredEmojis.length > 0 ? (
              filteredEmojis.map((item) => {
                const isSelected = tempSelected === item.emoji;
                return (
                  <TouchableOpacity
                    key={item.emoji}
                    onPress={() => setTempSelected(item.emoji)}
                    accessibilityRole="button"
                    accessibilityLabel={`Emoji ${item.emoji}`}
                    accessibilityState={{ selected: isSelected }}
                    style={[
                      styles.iconCell,
                      { width: itemSize, height: itemSize },
                      isSelected
                        ? {
                            borderColor: accentColor,
                            backgroundColor: accentTint,
                            borderWidth: 2,
                          }
                        : styles.iconCellDefault,
                    ]}>
                    <Text style={styles.emojiText}>{item.emoji}</Text>
                  </TouchableOpacity>
                );
              })
            ) : (
              <View style={styles.emptyContainer}>
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{`No emoji found for "${searchQuery}"`}</Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Footer: Note & Primary Action Button */}
        <View style={styles.footerContainer}>
          <Text style={[styles.helperNote, { color: colors.textSecondary }]}>
            40 built-in symbols. Switch to Emoji to use any emoji as your habit icon.
          </Text>
          <TouchableOpacity
            onPress={handleUseIcon}
            accessibilityRole="button"
            accessibilityLabel="Use this icon"
            style={[styles.useIconButton, { backgroundColor: colors.fabBackground }]}>
            <Text style={[styles.useIconButtonText, { color: colors.fabIcon }]}>Use this icon</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    zIndex: 100,
    elevation: 24,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheetContainer: {
    width: '100%',
    maxHeight: 690,
    height: '82%',
    backgroundColor: ThemeColors.cardBackground,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    paddingHorizontal: 16,
    paddingBottom: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.5,
    shadowRadius: 40,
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: ThemeColors.textPrimary,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2A2D34',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: '#0E0F12',
    borderRadius: 12,
    padding: 4,
    height: 44,
  },
  tabButton: {
    flex: 1,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  tabButtonActive: {
    backgroundColor: ThemeColors.textPrimary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#C4C7CF',
  },
  tabTextActive: {
    color: ThemeColors.background,
  },
  searchWrapper: {
    position: 'relative',
    marginTop: 12,
    marginBottom: 16,
  },
  searchIconPos: {
    position: 'absolute',
    left: 14,
    top: 15,
    zIndex: 1,
  },
  searchInput: {
    width: '100%',
    height: 48,
    borderRadius: 12,
    backgroundColor: '#0E0F12',
    borderWidth: 1,
    borderColor: '#2F323A',
    color: ThemeColors.textPrimary,
    fontSize: 16,
    paddingLeft: 40,
    paddingRight: 14,
  },
  gridScrollView: {
    flex: 1,
  },
  gridContent: {
    paddingBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  iconCell: {
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
  },
  iconCellDefault: {
    borderWidth: 0,
    backgroundColor: '#2A2D34',
  },
  emojiText: {
    fontSize: 24,
    textAlign: 'center',
  },
  emptyContainer: {
    width: '100%',
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyText: {
    color: ThemeColors.textSecondary,
    fontSize: 14,
  },
  footerContainer: {
    paddingTop: 8,
  },
  helperNote: {
    marginTop: 10,
    marginHorizontal: 2,
    fontSize: 13,
    lineHeight: 19,
    color: ThemeColors.textSecondary,
  },
  useIconButton: {
    marginTop: 16,
    width: '100%',
    height: 52,
    borderRadius: 14,
    backgroundColor: ThemeColors.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  useIconButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: ThemeColors.background,
  },
});
