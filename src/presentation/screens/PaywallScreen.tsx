import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CheckmarkIcon,
  CloseIcon,
  ShieldIcon,
  SparklesIcon,
} from '../components/common/SvgIcons';
import { useSettingsViewModel } from '../hooks/useSettingsViewModel';
import { useThemeColors } from '../theme/ThemeContext';
import { HeroModal } from '../components/modals/HeroModal';
import { TilestreakLogo } from '../components/common/TilestreakLogo';
import { hapticsService } from '../../services/haptics';
import {
  AVAILABLE_PACKAGES,
  loadPackages,
  purchase,
  PurchasePackage,
  restorePurchases,
} from '../../services/purchases';

const PERKS = [
  'Unlimited habits (free plan includes 3)',
  'Focus sessions with timer and audio cues',
  'Home and lock screen widgets',
  'Automatic and exportable JSON backups',
  'Archived habits and custom tint themes',
];

const TILE_HEIGHTS = [1, 2, 1, 3, 2, 3, 2, 3, 3, 2, 3, 3, 2, 3];

type PaywallModalType =
  | 'restoredSuccess'
  | 'restoreEmpty'
  | 'purchaseSuccess'
  | 'purchaseFailed'
  | 'terms'
  | 'privacy'
  | null;

export function PaywallScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { settings, setIsPro } = useSettingsViewModel();
  const [plans, setPlans] = useState<PurchasePackage[]>(AVAILABLE_PACKAGES);
  const [selectedPlanId, setSelectedPlanId] = useState<'monthly' | 'yearly' | 'lifetime'>('yearly');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeModal, setActiveModal] = useState<PaywallModalType>(null);

  useEffect(() => {
    loadPackages().then((p) => {
      setPlans(p);
      if (p.length > 0) {
        setSelectedPlanId(p[1]?.id || p[0].id);
      }
    });
  }, []);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[1] || plans[0];

  const handleClose = () => {
    router.back();
  };

  const handleRestorePurchases = async () => {
    try {
      hapticsService.light();
      setIsProcessing(true);
      const restored = await restorePurchases();
      if (restored) {
        setIsPro(true);
        setActiveModal('restoredSuccess');
      } else {
        setActiveModal('restoreEmpty');
      }
    } catch {
      setActiveModal('restoreEmpty');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleContinue = async () => {
    if (settings.isPro) {
      router.back();
      return;
    }
    try {
      hapticsService.light();
      setIsProcessing(true);
      const success = await purchase(selectedPlanId);
      if (success) {
        setIsPro(true);
        setActiveModal('purchaseSuccess');
      }
    } catch {
      setActiveModal('purchaseFailed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTerms = () => {
    hapticsService.light();
    setActiveModal('terms');
  };

  const handlePrivacy = () => {
    hapticsService.light();
    setActiveModal('privacy');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <ScrollView
        bounces={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 20, 28) },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Top Bar: Close button & Restore purchases */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={[styles.closeButton, { backgroundColor: colors.buttonBackground }]}
            activeOpacity={0.7}
            accessibilityLabel="Close"
            accessibilityRole="button"
            onPress={handleClose}>
            <CloseIcon size={20} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.restoreButton}
            activeOpacity={0.7}
            accessibilityLabel="Restore purchases"
            accessibilityRole="button"
            onPress={handleRestorePurchases}>
            <Text style={[styles.restoreButtonText, { color: colors.textSecondary }]}>
              {settings.isPro ? 'Pro Active' : 'Restore purchases'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Dynamic Streak Tiles Visualization */}
        <View style={styles.tilesContainer}>
          {TILE_HEIGHTS.map((colHeight, colIndex) => (
            <View key={colIndex} style={styles.tileColumn}>
              {[0, 1, 2].map((rowIndex) => {
                const lit = 2 - rowIndex < colHeight;
                const bg = lit
                  ? `rgba(76, 175, 80, ${(0.4 + colIndex * 0.04).toFixed(2)})`
                  : colors.cellEmpty;
                return (
                  <View
                    key={rowIndex}
                    style={[styles.tile, { backgroundColor: bg }]}
                  />
                );
              })}
            </View>
          ))}
        </View>

        {/* Brand Lockup */}
        <View style={styles.paywallBrandRow}>
          <TilestreakLogo variant="lockup-horizontal" size={24} isDark={colors.isDark} />
          <View style={styles.proTag}>
            <Text style={styles.proTagText}>PRO</Text>
          </View>
        </View>

        {/* Heading */}
        <Text style={[styles.heading, { color: colors.textPrimary }]}>Get more from your habits</Text>

        {/* Perks list */}
        <View style={styles.perksContainer}>
          {PERKS.map((perk, index) => (
            <View key={index} style={styles.perkRow}>
              <View style={styles.checkBadge}>
                <CheckmarkIcon size={13} color="#4CAF50" strokeWidth={3} />
              </View>
              <Text style={[styles.perkText, { color: colors.textPrimary }]}>{perk}</Text>
            </View>
          ))}
        </View>

        {/* Plans Selector */}
        <View style={styles.plansContainer}>
          {plans.map((plan) => {
            const isSelected = selectedPlanId === plan.id;
            return (
              <TouchableOpacity
                key={plan.id}
                style={[
                  styles.planCard,
                  {
                    backgroundColor: colors.cardBackground,
                    borderColor: isSelected ? '#4CAF50' : colors.borderSubtle,
                  },
                  isSelected && styles.planCardSelected,
                ]}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  hapticsService.light();
                  setSelectedPlanId(plan.id);
                }}>
                {/* Radio Circle */}
                <View
                  style={[
                    styles.radioCircle,
                    {
                      borderColor: isSelected ? '#4CAF50' : colors.borderInactive,
                    },
                    isSelected && styles.radioSelected,
                  ]}>
                  {isSelected && <View style={styles.radioDot} />}
                </View>

                {/* Plan Info */}
                <View style={styles.planInfo}>
                  <View style={styles.planNameRow}>
                    <Text style={[styles.planName, { color: colors.textPrimary }]}>{plan.name}</Text>
                    {plan.badgeText ? (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>{plan.badgeText}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[styles.planSub, { color: colors.textSecondary }]}>{plan.sub}</Text>
                </View>

                {/* Plan Price */}
                <Text style={[styles.planPrice, { color: colors.textPrimary }]}>{plan.price}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* CTA Continue Button */}
        <TouchableOpacity
          style={[styles.continueButton, isProcessing && { opacity: 0.7 }]}
          activeOpacity={0.85}
          disabled={isProcessing}
          accessibilityLabel="Continue"
          accessibilityRole="button"
          onPress={handleContinue}>
          {isProcessing ? (
            <ActivityIndicator color="#0E0F12" />
          ) : (
            <Text style={styles.continueButtonText}>
              {settings.isPro ? 'Pro Active' : 'Continue'}
            </Text>
          )}
        </TouchableOpacity>

        {/* Legal Disclaimer & Terms / Privacy Links */}
        <Text style={[styles.disclaimerText, { color: colors.textSecondary }]}>
          Subscriptions renew automatically until you cancel in your store account
          settings. Lifetime is a one-time purchase.{' '}
          <Text style={[styles.linkText, { color: colors.textPrimary }]} onPress={handleTerms}>
            Terms
          </Text>{' '}
          and{' '}
          <Text style={[styles.linkText, { color: colors.textPrimary }]} onPress={handlePrivacy}>
            Privacy
          </Text>
          .
        </Text>
      </ScrollView>

      {/* Restored Success Hero Modal */}
      <HeroModal
        visible={activeModal === 'restoredSuccess'}
        onClose={() => {
          setActiveModal(null);
          router.back();
        }}
        heroColor="#10B981"
        tagText="PURCHASES RESTORED"
        icon={<SparklesIcon size={34} color="#FFFFFF" strokeWidth={2} />}
        title="Pro Restored!"
        description="Your Tilestreak Pro subscription is active."
        primaryButton={{
          text: 'Continue',
          onPress: () => {
            setActiveModal(null);
            router.back();
          },
        }}
      />

      {/* Restore Empty Hero Modal */}
      <HeroModal
        visible={activeModal === 'restoreEmpty'}
        onClose={() => setActiveModal(null)}
        heroColor="#3B82F6"
        tagText="RESTORE PURCHASES"
        icon={<ShieldIcon size={34} color="#FFFFFF" strokeWidth={2} />}
        title="No Purchases Found"
        description="No prior active Tilestreak Pro subscription was found."
        primaryButton={{
          text: 'OK',
          onPress: () => setActiveModal(null),
        }}
      />

      {/* Purchase Success Hero Modal */}
      <HeroModal
        visible={activeModal === 'purchaseSuccess'}
        onClose={() => {
          setActiveModal(null);
          router.back();
        }}
        heroColor="#10B981"
        tagText="WELCOME TO PRO"
        icon={<SparklesIcon size={34} color="#FFFFFF" strokeWidth={2} />}
        title="Welcome to Pro!"
        description={`Subscribed to ${selectedPlan.name} (${selectedPlan.price}). All Pro features unlocked!`}
        primaryButton={{
          text: 'Get Started',
          onPress: () => {
            setActiveModal(null);
            router.back();
          },
        }}
      />

      {/* Purchase Failed Hero Modal */}
      <HeroModal
        visible={activeModal === 'purchaseFailed'}
        onClose={() => setActiveModal(null)}
        heroColor="#EF4444"
        tagText="TRANSACTION"
        icon={<CloseIcon size={34} color="#FFFFFF" strokeWidth={2} />}
        title="Purchase Incomplete"
        description="Unable to complete transaction. Please check your payment method and try again."
        primaryButton={{
          text: 'Try Again',
          onPress: () => setActiveModal(null),
        }}
      />

      {/* Terms Hero Modal */}
      <HeroModal
        visible={activeModal === 'terms'}
        onClose={() => setActiveModal(null)}
        heroColor="#3B82F6"
        tagText="TERMS"
        icon={<ShieldIcon size={34} color="#FFFFFF" strokeWidth={2} />}
        title="Terms of Service"
        description="Subscriptions auto-renew unless cancelled at least 24 hours before renewal. Manage anytime in Google Play Store settings."
        primaryButton={{
          text: 'Got It',
          onPress: () => setActiveModal(null),
        }}
      />

      {/* Privacy Hero Modal */}
      <HeroModal
        visible={activeModal === 'privacy'}
        onClose={() => setActiveModal(null)}
        heroColor="#10B981"
        tagText="PRIVACY"
        icon={<ShieldIcon size={34} color="#FFFFFF" strokeWidth={2} />}
        title="Private by Default"
        description="100% on-device storage. No tracking, ads, or data collection."
        primaryButton={{
          text: 'Got It',
          onPress: () => setActiveModal(null),
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  topBar: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restoreButton: {
    height: 44,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restoreButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  tilesContainer: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 3,
    alignSelf: 'flex-start',
  },
  tileColumn: {
    flexDirection: 'column',
    gap: 3,
  },
  tile: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  paywallBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
  },
  proTag: {
    backgroundColor: '#22C55E',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  proTagText: {
    color: '#0E0F12',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  heading: {
    marginTop: 12,
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  perksContainer: {
    marginTop: 18,
    gap: 12,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(76, 175, 80, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  perkText: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  plansContainer: {
    marginTop: 22,
    gap: 10,
  },
  planCard: {
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  planCardSelected: {
    borderWidth: 2,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: '#4CAF50',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4CAF50',
  },
  planInfo: {
    flex: 1,
  },
  planNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  planName: {
    fontSize: 16,
    fontWeight: '600',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#4CAF50',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0E0F12',
    letterSpacing: 0.5,
  },
  planSub: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  planPrice: {
    fontSize: 16,
    fontWeight: '700',
  },
  continueButton: {
    marginTop: 20,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  disclaimerText: {
    marginTop: 14,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  linkText: {
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
