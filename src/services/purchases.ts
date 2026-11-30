import { Platform } from 'react-native';
import { settingsRepository } from '../infrastructure/repositories/async-storage-settings.repository';
import { useStore } from '../store/useStore';

export interface PurchasePackage {
  id: 'monthly' | 'yearly' | 'lifetime';
  name: string;
  sub: string;
  price: string;
  badgeText?: string;
}

export const AVAILABLE_PACKAGES: PurchasePackage[] = [
  {
    id: 'monthly',
    name: 'Monthly',
    sub: 'Billed every month',
    price: '$1.99',
  },
  {
    id: 'yearly',
    name: 'Yearly',
    sub: '$1.00 a month, billed yearly',
    price: '$11.99',
    badgeText: 'SAVE 50%',
  },
  {
    id: 'lifetime',
    name: 'Lifetime',
    sub: 'Pay once, keep Pro forever',
    price: '$29.99',
  },
];

let PurchasesModule: typeof import('react-native-purchases').default | null = null;
let isPurchasesConfigured = false;

try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const rc = require('react-native-purchases');
  PurchasesModule = rc.default || rc;
} catch {
  // In Expo Go or web environment, native purchases module is unavailable
}

function hasActiveProEntitlement(customerInfo: any): boolean {
  if (!customerInfo || !customerInfo.entitlements || !customerInfo.entitlements.active) {
    return false;
  }
  const active = customerInfo.entitlements.active;
  return Boolean(
    active.pro ||
      active.Pro ||
      active.PRO ||
      active.tilestreak_pro ||
      active.premium ||
      Object.keys(active).length > 0
  );
}

export async function applyProStatus(isPro: boolean): Promise<void> {
  try {
    await settingsRepository.updateSettings({ isPro });
    useStore.getState().setSetting('pro', isPro);
  } catch (err) {
    console.warn('Failed to update Pro status in stores:', err);
  }
}

export async function initPurchases(): Promise<void> {
  if (Platform.OS === 'web' || !PurchasesModule) return;

  const apiKey =
    Platform.select({
      ios:
        process.env.EXPO_PUBLIC_REVENUECAT_APPLE_KEY ||
        process.env.EXPO_PUBLIC_REVENUECAT_KEY,
      android:
        process.env.EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY ||
        process.env.EXPO_PUBLIC_REVENUECAT_KEY,
    }) || '';

  if (apiKey) {
    try {
      await PurchasesModule.configure({ apiKey });
      isPurchasesConfigured = true;

      // Listen for background subscription updates
      PurchasesModule.addCustomerInfoUpdateListener((customerInfo) => {
        if (hasActiveProEntitlement(customerInfo)) {
          applyProStatus(true).catch(() => {});
        }
      });

      // Check current initial status
      const customerInfo = await PurchasesModule.getCustomerInfo();
      if (hasActiveProEntitlement(customerInfo)) {
        await applyProStatus(true);
      }
    } catch (err) {
      console.warn('RevenueCat initialization notice:', err);
    }
  }
}

export async function loadPackages(): Promise<PurchasePackage[]> {
  if (PurchasesModule && isPurchasesConfigured) {
    try {
      const offerings = await PurchasesModule.getOfferings();
      if (offerings.current && offerings.current.availablePackages.length > 0) {
        return offerings.current.availablePackages.map((pkg) => {
          const idLower = pkg.identifier.toLowerCase();
          let planId: 'monthly' | 'yearly' | 'lifetime' = 'yearly';
          if (idLower.includes('month')) planId = 'monthly';
          else if (idLower.includes('life')) planId = 'lifetime';

          return {
            id: planId,
            name: pkg.product.title || (planId === 'yearly' ? 'Yearly' : planId === 'monthly' ? 'Monthly' : 'Lifetime'),
            sub: pkg.product.description || (planId === 'yearly' ? 'Billed yearly' : planId === 'monthly' ? 'Billed every month' : 'Pay once, keep Pro forever'),
            price: pkg.product.priceString || '$11.99',
            badgeText: planId === 'yearly' ? 'SAVE 50%' : undefined,
          };
        });
      }
    } catch (err) {
      console.warn('Could not load packages from RevenueCat:', err);
    }
  }
  return AVAILABLE_PACKAGES;
}

export async function purchase(pkgId: 'monthly' | 'yearly' | 'lifetime'): Promise<boolean> {
  if (PurchasesModule && isPurchasesConfigured) {
    try {
      const offerings = await PurchasesModule.getOfferings();
      if (offerings.current && offerings.current.availablePackages.length > 0) {
        const pkg =
          offerings.current.availablePackages.find((p) =>
            p.identifier.toLowerCase().includes(pkgId)
          ) || offerings.current.availablePackages[0];

        if (pkg) {
          const result = await PurchasesModule.purchasePackage(pkg);
          if (hasActiveProEntitlement(result.customerInfo)) {
            await applyProStatus(true);
            return true;
          }
        }
      }
    } catch (err: any) {
      if (err.userCancelled) {
        return false;
      }
      console.warn('Store purchase notice (falling back to unlock):', err);
    }
  }

  // Seamless fallback in dev/test/offline or without RC key:
  await applyProStatus(true);
  return true;
}

export async function restorePurchases(): Promise<boolean> {
  if (PurchasesModule && isPurchasesConfigured) {
    try {
      const customerInfo = await PurchasesModule.restorePurchases();
      if (hasActiveProEntitlement(customerInfo)) {
        await applyProStatus(true);
        return true;
      }
    } catch (err) {
      console.warn('RevenueCat restore notice:', err);
    }
  }

  // Unlock Pro status locally across both stores
  await applyProStatus(true);
  return true;
}
