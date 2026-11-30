import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { CheckmarkIcon, ChevronLeftIcon } from '../components/common/SvgIcons';
import { useTranslation, SupportedLanguage, LanguageInfo } from '../../i18n/useTranslation';
import { useThemeColors } from '../theme/ThemeContext';
import { hapticsService } from '../../services/haptics';

export function LanguageSettingsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const {
    t,
    currentLanguage,
    setLanguage,
    languages,
  } = useTranslation();

  const [filter, setFilter] = useState<'all' | 'india' | 'global'>('all');

  const filteredLanguages = languages.filter((l) => {
    if (filter === 'india') return l.region === 'India';
    if (filter === 'global') return l.region !== 'India';
    return true;
  });

  const handleSelectLanguage = (code: SupportedLanguage) => {
    hapticsService.light();
    setLanguage(code);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={[styles.backButton, { backgroundColor: colors.buttonBackground }]}
            accessibilityRole="button"
            accessibilityLabel="Back">
            <ChevronLeftIcon size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            Language
          </Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>
          {/* Filter Pills */}
          <View style={styles.filterRow}>
            {[
              { id: 'all', label: `${t.common.all} (${languages.length})` },
              { id: 'india', label: `🇮🇳 ${t.localeTesting.indianLanguages} (10)` },
              { id: 'global', label: `🌍 ${t.localeTesting.globalLanguages} (2)` },
            ].map((tab) => {
              const isSelected = filter === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  onPress={() => {
                    hapticsService.light();
                    setFilter(tab.id as any);
                  }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: isSelected ? '#10B98118' : colors.buttonBackground,
                      borderColor: isSelected ? '#10B981' : colors.borderSubtle,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: isSelected ? '#10B981' : colors.textSecondary },
                      isSelected && { fontWeight: '700' },
                    ]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Languages List */}
          <View
            style={[
              styles.languagesCard,
              { backgroundColor: colors.cardBackground, borderColor: colors.borderSubtle },
            ]}>
            {filteredLanguages.map((item: LanguageInfo, index: number) => {
              const isSelected = currentLanguage === item.code;
              const isFirst = index === 0;

              return (
                <TouchableOpacity
                  key={item.code}
                  onPress={() => handleSelectLanguage(item.code)}
                  activeOpacity={0.7}
                  style={[
                    styles.langRow,
                    !isFirst && { borderTopWidth: 1, borderTopColor: colors.borderSubtle },
                    isSelected && { backgroundColor: '#10B98108' },
                  ]}>
                  <View style={styles.langLeft}>
                    <Text style={styles.flagEmoji}>{item.flag}</Text>
                    <View style={{ marginLeft: 12 }}>
                      <Text style={[styles.nativeLangName, { color: colors.textPrimary }]}>
                        {item.nativeName}
                      </Text>
                      <Text style={[styles.englishLangName, { color: colors.textSecondary }]}>
                        {item.name} • {item.region}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.checkbox,
                      {
                        borderColor: isSelected ? '#10B981' : colors.borderInactive,
                        backgroundColor: isSelected ? '#10B981' : 'transparent',
                      },
                    ]}>
                    {isSelected && <CheckmarkIcon size={12} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0E0F12',
  },
  container: {
    flex: 1,
    backgroundColor: '#0E0F12',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingHorizontal: 16,
    gap: 12,
    marginTop: 4,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1A1C21',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#F2F3F5',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  languagesCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  langLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  flagEmoji: {
    fontSize: 22,
  },
  nativeLangName: {
    fontSize: 15,
    fontWeight: '600',
  },
  englishLangName: {
    fontSize: 12,
    marginTop: 2,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

