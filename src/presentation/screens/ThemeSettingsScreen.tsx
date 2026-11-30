import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { AppThemeOption } from '../../core/domain/models/settings.model';
import {
  CheckmarkIcon,
  ChevronLeftIcon,
  DeviceIcon,
  MoonIcon,
  SparklesIcon,
  SunIcon,
} from '../components/common/SvgIcons';
import { useAppTheme } from '../theme/ThemeContext';
import { useStore } from '../../store/useStore';
import { hapticsService } from '../../services/haptics';
import {
  SCENERY_THEMES,
  SceneryArtwork,
  SceneryThemeDef,
} from '../components/theme/SceneryArtwork';

interface ThemeOptionItem {
  id: AppThemeOption;
  title: string;
  subtitle: string;
  icon: 'dark' | 'light' | 'system';
  accentColor: string;
}

const THEME_OPTIONS: ThemeOptionItem[] = [
  {
    id: 'Dark',
    title: 'Dark Mode',
    subtitle: 'Dark surface with high contrast',
    icon: 'dark',
    accentColor: '#10B981',
  },
  {
    id: 'Light',
    title: 'Light Mode',
    subtitle: 'Clean daylight appearance',
    icon: 'light',
    accentColor: '#F59E0B',
  },
  {
    id: 'System',
    title: 'System Default',
    subtitle: 'Match device appearance',
    icon: 'system',
    accentColor: '#3B82F6',
  },
];

export function ThemeSettingsScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { theme, sceneryTheme, colors, setTheme, setSceneryTheme } = useAppTheme();

  // 3-column grid width calculation
  const horizontalPadding = 16;
  const gridGap = 10;
  const cardWidth = Math.floor((width - horizontalPadding * 2 - gridGap * 2) / 3);
  const cardHeight = Math.floor(cardWidth * 1.82);

  const handleSelectBasicTheme = (selectedTheme: AppThemeOption) => {
    hapticsService.light();
    setTheme(selectedTheme);
    useStore.getState().setSetting('theme', selectedTheme.toLowerCase() as any);
  };

  const handleSelectSceneryTheme = (sceneryDef: SceneryThemeDef) => {
    hapticsService.medium();
    setSceneryTheme(sceneryDef.id);
    if (Platform.OS === 'android') {
      ToastAndroid.show(`Applied "${sceneryDef.name}" theme`, ToastAndroid.SHORT);
    }
  };

  const handleResetSceneryTheme = () => {
    hapticsService.light();
    setSceneryTheme(null);
    if (Platform.OS === 'android') {
      ToastAndroid.show('Restored default clean background', ToastAndroid.SHORT);
    }
  };

  const renderIcon = (type: 'dark' | 'light' | 'system', color: string) => {
    if (type === 'dark') return <MoonIcon size={20} color={color} strokeWidth={2} />;
    if (type === 'light') return <SunIcon size={20} color={color} strokeWidth={2} />;
    return <DeviceIcon size={20} color={color} strokeWidth={2} />;
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}>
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
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Theme</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Scrollable Content */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) + 32 },
          ]}
          showsVerticalScrollIndicator={false}>
          {/* Section 1: Standard Appearance */}
          <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
            APPEARANCE
          </Text>

          <View
            style={[
              styles.cardGroup,
              { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
            ]}>
            {THEME_OPTIONS.map((item, index) => {
              const isSelected = theme === item.id;
              const isLast = index === THEME_OPTIONS.length - 1;

              return (
                <Pressable
                  key={item.id}
                  style={({ pressed }) => [
                    styles.row,
                    !isLast && { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
                    isSelected && { backgroundColor: `${item.accentColor}0C` },
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={() => handleSelectBasicTheme(item.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${item.title}, ${item.subtitle}`}>
                  {/* Icon */}
                  <View
                    style={[
                      styles.iconBubble,
                      {
                        backgroundColor: isSelected
                          ? `${item.accentColor}18`
                          : colors.buttonBackground,
                      },
                    ]}>
                    {renderIcon(item.icon, isSelected ? item.accentColor : colors.textSecondary)}
                  </View>

                  {/* Texts */}
                  <View style={styles.textContainer}>
                    <Text style={[styles.title, { color: colors.textPrimary }]}>
                      {item.title}
                    </Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                      {item.subtitle}
                    </Text>
                  </View>

                  {/* Radio Indicator */}
                  <View
                    style={[
                      styles.radioCircle,
                      {
                        borderColor: isSelected ? item.accentColor : colors.borderInactive,
                        backgroundColor: isSelected ? item.accentColor : 'transparent',
                      },
                    ]}>
                    {isSelected && (
                      <CheckmarkIcon size={12} color="#FFFFFF" strokeWidth={3} />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Section 2: Advance Scenery Themes (3:3 Ratio Grid) */}
          <View style={styles.advanceSection}>
            <View style={styles.advanceHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                  Advance
                </Text>
                <View style={[styles.advanceBadge, { backgroundColor: '#10B9811C' }]}>
                  <Text style={styles.advanceBadgeText}>Scenery Themes</Text>
                </View>
              </View>

              {sceneryTheme && (
                <TouchableOpacity
                  onPress={handleResetSceneryTheme}
                  activeOpacity={0.7}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={[styles.resetText, { color: colors.textSecondary }]}>
                    Reset
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
              Tap any view to apply its dynamic illustrated landscape & sky as your theme
            </Text>

            {/* 3x3 Grid of Views (3 items per row) */}
            <View style={styles.gridContainer}>
              {SCENERY_THEMES.map((item) => {
                const isSelected = sceneryTheme === item.id;

                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.sceneryCard,
                      {
                        width: cardWidth,
                        height: cardHeight,
                        borderColor: isSelected ? '#FFFFFF' : '#30363D',
                        borderWidth: isSelected ? 2.5 : 1,
                      },
                    ]}
                    onPress={() => handleSelectSceneryTheme(item)}
                    activeOpacity={0.82}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.name} scenery theme`}>
                    {/* SVG Vector Artwork */}
                    <View style={styles.sceneryArtWrapper}>
                      <SceneryArtwork theme={item} />
                    </View>

                    {/* Active Selected Check Badge */}
                    {isSelected && (
                      <View style={styles.activeCheckBadge}>
                        <CheckmarkIcon size={11} color="#FFFFFF" strokeWidth={3} />
                      </View>
                    )}

                    {/* Footer Title Label */}
                    <View style={styles.cardFooter}>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {item.name}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}

              {/* 9th Grid Item: Default Minimal Clean Theme */}
              <TouchableOpacity
                style={[
                  styles.sceneryCard,
                  {
                    width: cardWidth,
                    height: cardHeight,
                    borderColor: !sceneryTheme ? '#FFFFFF' : '#30363D',
                    borderWidth: !sceneryTheme ? 2.5 : 1,
                    backgroundColor: colors.cardBackground,
                  },
                ]}
                onPress={handleResetSceneryTheme}
                activeOpacity={0.82}
                accessibilityRole="button"
                accessibilityLabel="Default Solid Theme">
                <View
                  style={[
                    styles.sceneryArtWrapper,
                    {
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: colors.buttonBackground,
                      gap: 8,
                    },
                  ]}>
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 19,
                      backgroundColor: '#10B98118',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <SparklesIcon size={20} color="#10B981" strokeWidth={2} />
                  </View>
                  <Text
                    style={{
                      color: colors.textSecondary,
                      fontSize: 11,
                      fontWeight: '600',
                    }}>
                    Clean Solid
                  </Text>
                </View>

                {!sceneryTheme && (
                  <View style={styles.activeCheckBadge}>
                    <CheckmarkIcon size={11} color="#FFFFFF" strokeWidth={3} />
                  </View>
                )}

                <View style={styles.cardFooter}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    Default
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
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
    height: 54,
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
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 4,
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
    paddingVertical: 14,
  },
  iconBubble: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  textContainer: {
    flex: 1,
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
  advanceSection: {
    marginTop: 28,
  },
  advanceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  advanceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  advanceBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
  },
  resetText: {
    fontSize: 13,
    fontWeight: '600',
  },
  sectionSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  sceneryCard: {
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#0D0C12',
  },
  sceneryArtWrapper: {
    flex: 1,
    width: '100%',
    overflow: 'hidden',
  },
  activeCheckBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 4,
    zIndex: 10,
  },
  cardFooter: {
    backgroundColor: 'rgba(13, 12, 18, 0.94)',
    paddingVertical: 7,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  cardTitle: {
    color: '#F0F6FC',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
});
