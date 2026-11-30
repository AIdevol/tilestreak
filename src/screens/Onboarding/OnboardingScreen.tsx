import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogoMark } from '../../components/LogoMark';
import { useStore } from '../../store/useStore';
import { useThemeColors } from '../../presentation/theme/ThemeContext';
import { ShieldIcon } from '../../presentation/components/common/SvgIcons';
import { ensurePermission } from '../../services/notifications';
import { PermissionsSetupModal } from '../../presentation/components/modals/PermissionsSetupModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OnboardingSlide {
  id: string;
  title: string;
  description: string;
  heroType: 'logo' | 'feature_tiles' | 'focus_shield' | 'privacy';
}

const SLIDES: OnboardingSlide[] = [
  {
    id: 'slide_1',
    title: 'Every day counts',
    description:
      'Build lasting daily, weekly, and monthly habits with beautiful, visual streak contribution grids.',
    heroType: 'logo',
  },
  {
    id: 'slide_2',
    title: 'Your habits, your rules',
    description:
      'Customize colors, track multiple frequencies, log notes, and glance at your consistency at a glance.',
    heroType: 'feature_tiles',
  },
  {
    id: 'slide_3',
    title: 'Focus Shield Protection',
    description:
      'Shield your streak by automatically blocking Instagram, Facebook & Twitter while your focus timer runs.',
    heroType: 'focus_shield',
  },
  {
    id: 'slide_4',
    title: 'Private & offline-first',
    description:
      'Everything stays 100% on your device. Export safe JSON backups with no accounts, ads, or tracking.',
    heroType: 'privacy',
  },
];

export function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const setSetting = useStore((s) => s.setSetting);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const listRef = useRef<FlatList>(null);

  const finish = async () => {
    ensurePermission().catch(() => {});
    setSetting('onboarded', true);
    router.replace('/');
  };

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
    } else {
      setShowPermissionsModal(true);
    }
  };

  const handleFinishWithPermissions = () => {
    setShowPermissionsModal(false);
    finish();
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const page = Math.round(x / SCREEN_WIDTH);
    if (page !== currentIndex && page >= 0 && page < SLIDES.length) {
      setCurrentIndex(page);
    }
  };

  const renderItem = ({ item }: { item: OnboardingSlide }) => {
    return (
      <View style={[styles.slideContainer, { width: SCREEN_WIDTH }]}>
        <View style={styles.heroArea}>
          {item.heroType === 'logo' && (
            <LogoMark size={200} accent="#5BD66F" autoPlay={true} />
          )}
          {item.heroType === 'feature_tiles' && (
            <View style={styles.featureIllustration}>
              <LogoMark size={180} accent="#2196F3" autoPlay={false} />
            </View>
          )}
          {item.heroType === 'focus_shield' && (
            <View style={styles.featureIllustration}>
              <View
                style={{
                  width: 140,
                  height: 140,
                  borderRadius: 70,
                  backgroundColor: 'rgba(16, 185, 129, 0.15)',
                  borderWidth: 2,
                  borderColor: 'rgba(16, 185, 129, 0.4)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <ShieldIcon size={64} color="#10B981" strokeWidth={2.4} />
              </View>
            </View>
          )}
          {item.heroType === 'privacy' && (
            <View style={styles.featureIllustration}>
              <LogoMark size={180} accent="#FF9800" autoPlay={false} />
            </View>
          )}
        </View>

        <View style={styles.textArea}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{item.title}</Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>{item.description}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top', 'left', 'right', 'bottom']}>
      {/* Top Header with Skip Button */}
      <View style={styles.topHeader}>
        <View style={styles.headerSpacer} />
        {currentIndex < SLIDES.length - 1 ? (
          <TouchableOpacity
            style={styles.skipButton}
            activeOpacity={0.7}
            onPress={finish}>
            <Text style={[styles.skipButtonText, { color: colors.textSecondary }]}>Skip</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      {/* Swipable Carousel */}
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onMomentumScrollEnd={onScroll}
        style={styles.carousel}
      />

      {/* Bottom Area: Dots indicator & Primary Action */}
      <View style={[styles.bottomArea, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={styles.dotsContainer}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === currentIndex
                  ? [styles.dotActive, { backgroundColor: colors.textPrimary }]
                  : [styles.dotInactive, { backgroundColor: colors.borderInactive }],
              ]}
            />
          ))}
        </View>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.fabBackground }]}
          activeOpacity={0.85}
          onPress={handleNext}>
          <Text style={[styles.actionButtonText, { color: colors.fabIcon }]}>
            {currentIndex === SLIDES.length - 1 ? 'Get started' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>

      <PermissionsSetupModal
        visible={showPermissionsModal}
        onClose={handleFinishWithPermissions}
        title="Setup App Permissions"
        subtitle="Grant notifications and over-app display to ensure streak reminders and the distraction shield work seamlessly."
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0E0F12',
  },
  topHeader: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  headerSpacer: {
    width: 60,
  },
  skipButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  skipButtonText: {
    color: '#9A9EA8',
    fontSize: 15,
    fontWeight: '600',
  },
  carousel: {
    flex: 1,
  },
  slideContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  heroArea: {
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureIllustration: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textArea: {
    alignItems: 'center',
    marginTop: 24,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: '#F2F3F5',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: '#9A9EA8',
    textAlign: 'center',
    marginTop: 12,
  },
  bottomArea: {
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 20,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 24,
    backgroundColor: '#F2F3F5',
  },
  dotInactive: {
    width: 8,
    backgroundColor: '#2F323A',
  },
  actionButton: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    backgroundColor: '#F2F3F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0E0F12',
  },
});
