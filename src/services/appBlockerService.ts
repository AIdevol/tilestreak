import AsyncStorage from '@react-native-async-storage/async-storage';
import type * as NotificationsType from 'expo-notifications';
import { Platform } from 'react-native';
import { nativeAppBlocker } from './nativeAppBlocker';

const BLOCKED_APP_IDS_KEY = '@tilestreak_blocked_app_ids_v2';
const CUSTOM_APPS_KEY = '@tilestreak_custom_blocked_apps_v2';
const MASTER_ENABLED_KEY = '@tilestreak_app_blocker_master_enabled_v1';
const ACCESSIBILITY_PROMPTED_KEY = '@tilestreak_accessibility_prompt_shown_v1';

let Notifications: typeof NotificationsType | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Notifications = require('expo-notifications');
} catch {
  // Safe fallback
}

export interface BlockableApp {
  id: string;
  name: string;
  icon: string;
  category: 'social' | 'video' | 'entertainment' | 'custom';
  color: string;
  isDefault: boolean;
  packageName?: string;
  installedIconUri?: string | null;
}

export const PRESET_BLOCKABLE_APPS: BlockableApp[] = [
  {
    id: 'instagram',
    name: 'Instagram',
    icon: '📸',
    category: 'social',
    color: '#E1306C',
    isDefault: true,
    packageName: 'com.instagram.android',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    icon: '👤',
    category: 'social',
    color: '#1877F2',
    isDefault: true,
    packageName: 'com.facebook.katana',
  },
  {
    id: 'twitter',
    name: 'Twitter / X',
    icon: '🐦',
    category: 'social',
    color: '#1DA1F2',
    isDefault: true,
    packageName: 'com.twitter.android',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    icon: '🎵',
    category: 'social',
    color: '#FE2C55',
    isDefault: true,
    packageName: 'com.zhiliaoapp.musically',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    icon: '▶️',
    category: 'video',
    color: '#FF0000',
    isDefault: true,
    packageName: 'com.google.android.youtube',
  },
  {
    id: 'reddit',
    name: 'Reddit',
    icon: '🤖',
    category: 'social',
    color: '#FF4500',
    isDefault: false,
    packageName: 'com.reddit.frontpage',
  },
  {
    id: 'snapchat',
    name: 'Snapchat',
    icon: '👻',
    category: 'social',
    color: '#FFFC00',
    isDefault: false,
    packageName: 'com.snapchat.android',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    icon: '💬',
    category: 'social',
    color: '#25D366',
    isDefault: false,
    packageName: 'com.whatsapp',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    icon: '💼',
    category: 'social',
    color: '#0A66C2',
    isDefault: false,
    packageName: 'com.linkedin.android',
  },
  {
    id: 'netflix',
    name: 'Netflix',
    icon: '🎬',
    category: 'entertainment',
    color: '#E50914',
    isDefault: false,
    packageName: 'com.netflix.mediaclient',
  },
  {
    id: 'telegram',
    name: 'Telegram',
    icon: '✈️',
    category: 'social',
    color: '#24A1DE',
    isDefault: false,
    packageName: 'org.telegram.messenger',
  },
  {
    id: 'discord',
    name: 'Discord',
    icon: '🎮',
    category: 'social',
    color: '#5865F2',
    isDefault: false,
    packageName: 'com.discord',
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    icon: '📌',
    category: 'social',
    color: '#E60023',
    isDefault: false,
    packageName: 'com.pinterest',
  },
  {
    id: 'twitch',
    name: 'Twitch',
    icon: '👾',
    category: 'entertainment',
    color: '#9146FF',
    isDefault: false,
    packageName: 'tv.twitch.android.app',
  },
];

class AppBlockerService {
  private blockedIds: Set<string> = new Set(['instagram', 'facebook', 'twitter', 'youtube', 'tiktok', 'reddit']);
  private customApps: BlockableApp[] = [];
  private installedDeviceApps: BlockableApp[] = [];
  private isLoaded = false;
  private isMasterEnabledState = true;
  private isFocusSessionActive = false;
  private currentHabitName = '';
  private backgroundedAt: number | null = null;
  private distractionWarningNotificationId: string | null = null;
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.init();
  }

  private async init() {
    try {
      const [savedIds, savedCustom, savedMaster] = await Promise.all([
        AsyncStorage.getItem(BLOCKED_APP_IDS_KEY),
        AsyncStorage.getItem(CUSTOM_APPS_KEY),
        AsyncStorage.getItem(MASTER_ENABLED_KEY),
      ]);

      if (savedMaster !== null) {
        this.isMasterEnabledState = savedMaster === 'true';
      }

      if (savedIds) {
        const parsed = JSON.parse(savedIds) as string[];
        if (Array.isArray(parsed)) {
          this.blockedIds = new Set(parsed);
        }
      } else {
        // Default to Instagram, Facebook, Twitter, and YouTube
        this.blockedIds = new Set(['instagram', 'facebook', 'twitter', 'youtube']);
        await AsyncStorage.setItem(
          BLOCKED_APP_IDS_KEY,
          JSON.stringify(['instagram', 'facebook', 'twitter', 'youtube'])
        );
      }

      if (savedCustom) {
        const parsedCustom = JSON.parse(savedCustom) as BlockableApp[];
        if (Array.isArray(parsedCustom)) {
          this.customApps = parsedCustom;
        }
      }

      if (Platform.OS === 'android') {
        this.loadInstalledDeviceApps();
      }
    } catch (err) {
      console.warn('Failed to load blocked apps from storage:', err);
    } finally {
      this.isLoaded = true;
      this.notify();
    }
  }

  public async loadInstalledDeviceApps(): Promise<BlockableApp[]> {
    if (Platform.OS !== 'android') return [];

    try {
      const deviceApps = await nativeAppBlocker.getInstalledApps();
      if (!deviceApps || deviceApps.length === 0) return [];

      const mapped: BlockableApp[] = [];
      const presetPackageMap = new Map<string, string>();
      for (const preset of PRESET_BLOCKABLE_APPS) {
        if (preset.packageName) {
          presetPackageMap.set(preset.packageName.toLowerCase(), preset.id);
        }
      }

      for (const dApp of deviceApps) {
        const pkgLower = dApp.packageName.toLowerCase();
        const matchingPresetId = presetPackageMap.get(pkgLower);
        if (matchingPresetId) {
          const target = PRESET_BLOCKABLE_APPS.find((p) => p.id === matchingPresetId);
          if (target && dApp.iconUri) {
            target.installedIconUri = dApp.iconUri;
          }
        } else if (dApp.iconUri) {
          mapped.push({
            id: `installed_${pkgLower}`,
            name: dApp.appName,
            icon: '📱',
            category: 'custom',
            color: '#6366F1',
            isDefault: false,
            packageName: dApp.packageName,
            installedIconUri: dApp.iconUri,
          });
        }
      }

      this.installedDeviceApps = mapped;
      this.notify();
      return mapped;
    } catch (err) {
      console.warn('Failed to load installed device apps:', err);
      return [];
    }
  }

  private notify() {
    this.listeners.forEach((listener) => listener());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public isMasterEnabled(): boolean {
    return this.isMasterEnabledState;
  }

  public async setMasterEnabled(enabled: boolean): Promise<void> {
    this.isMasterEnabledState = enabled;
    try {
      await AsyncStorage.setItem(MASTER_ENABLED_KEY, String(enabled));
    } catch (err) {
      console.warn('Failed to save master blocker enabled state:', err);
    }

    if (!enabled && this.isFocusSessionActive) {
      if (Platform.OS === 'android') {
        await nativeAppBlocker.stopFocusLockdown();
      }
    } else if (enabled && this.isFocusSessionActive) {
      if (Platform.OS === 'android') {
        await nativeAppBlocker.startFocusLockdown(
          this.getBlockedAppIds(),
          this.currentHabitName
        );
      }
    }
    this.notify();
  }

  public async toggleMasterEnabled(): Promise<boolean> {
    const next = !this.isMasterEnabledState;
    await this.setMasterEnabled(next);
    return next;
  }

  public async hasPromptedAccessibility(): Promise<boolean> {
    try {
      const val = await AsyncStorage.getItem(ACCESSIBILITY_PROMPTED_KEY);
      return val === 'true';
    } catch {
      return false;
    }
  }

  public async markAccessibilityPrompted(): Promise<void> {
    try {
      await AsyncStorage.setItem(ACCESSIBILITY_PROMPTED_KEY, 'true');
    } catch (err) {
      console.warn('Failed to mark accessibility prompted:', err);
    }
  }

  public async resetAccessibilityPromptState(): Promise<void> {
    try {
      await AsyncStorage.removeItem(ACCESSIBILITY_PROMPTED_KEY);
    } catch {
      // ignore
    }
  }

  public async isAccessibilityPermissionGranted(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;
    return await nativeAppBlocker.isAccessibilityServiceEnabled();
  }

  public async shouldShowFirstTimeAccessibilityPrompt(): Promise<boolean> {
    return false;
  }

  public getAllApps(): BlockableApp[] {
    return [
      ...PRESET_BLOCKABLE_APPS,
      ...this.installedDeviceApps,
      ...this.customApps,
    ];
  }

  public getBlockedAppIds(): string[] {
    return Array.from(this.blockedIds);
  }

  public getBlockedApps(): BlockableApp[] {
    const all = this.getAllApps();
    return all.filter((app) => this.blockedIds.has(app.id));
  }

  public isAppBlocked(id: string): boolean {
    return this.blockedIds.has(id);
  }

  public async toggleApp(id: string): Promise<boolean> {
    if (this.blockedIds.has(id)) {
      this.blockedIds.delete(id);
    } else {
      this.blockedIds.add(id);
    }
    await this.persist();
    this.notify();
    return this.blockedIds.has(id);
  }

  public async setBlockedApps(ids: string[]): Promise<void> {
    this.blockedIds = new Set(ids);
    await this.persist();
    this.notify();
  }

  public async addCustomApp(name: string, icon = '📱'): Promise<BlockableApp> {
    const trimmed = name.trim();
    const id = `custom_${Date.now()}_${trimmed.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    const newApp: BlockableApp = {
      id,
      name: trimmed,
      icon,
      category: 'custom',
      color: '#6366F1',
      isDefault: false,
    };

    this.customApps.push(newApp);
    this.blockedIds.add(id);

    try {
      await AsyncStorage.setItem(CUSTOM_APPS_KEY, JSON.stringify(this.customApps));
      await this.persist();
    } catch (err) {
      console.warn('Failed to save custom app:', err);
    }

    this.notify();
    return newApp;
  }

  public async removeCustomApp(id: string): Promise<void> {
    this.customApps = this.customApps.filter((a) => a.id !== id);
    this.blockedIds.delete(id);

    try {
      await AsyncStorage.setItem(CUSTOM_APPS_KEY, JSON.stringify(this.customApps));
      await this.persist();
    } catch (err) {
      console.warn('Failed to remove custom app:', err);
    }

    this.notify();
  }

  private async persist(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        BLOCKED_APP_IDS_KEY,
        JSON.stringify(Array.from(this.blockedIds))
      );
    } catch (err) {
      console.warn('Failed to persist blocked apps:', err);
    }
  }

  /**
   * Start Focus Mode lockdown shield
   */
  public async startFocusLockdown(
    habitName: string,
    endsAtMillis?: number
  ): Promise<void> {
    if (!this.isMasterEnabledState) {
      this.isFocusSessionActive = false;
      return;
    }

    this.isFocusSessionActive = true;
    this.currentHabitName = habitName;
    this.backgroundedAt = null;

    // Trigger Android Kotlin native system blocking
    if (Platform.OS === 'android') {
      await nativeAppBlocker.startFocusLockdown(
        this.getBlockedAppIds(),
        habitName,
        endsAtMillis
      );
    }
  }

  /**
   * Stop Focus Mode lockdown shield
   */
  public async stopFocusLockdown(): Promise<void> {
    this.isFocusSessionActive = false;
    this.currentHabitName = '';
    this.backgroundedAt = null;

    // Stop Android Kotlin native system blocking
    if (Platform.OS === 'android') {
      await nativeAppBlocker.stopFocusLockdown();
    }

    if (this.distractionWarningNotificationId && Notifications) {
      try {
        await Notifications.cancelScheduledNotificationAsync(
          this.distractionWarningNotificationId
        );
      } catch {
        // ignore
      }
      this.distractionWarningNotificationId = null;
    }
  }

  /**
   * Called when app enters background while focus session is running
   */
  public async handleAppBackground(): Promise<void> {
    if (!this.isFocusSessionActive || !this.isMasterEnabledState) return;

    this.backgroundedAt = Date.now();
    const blockedNames = this.getBlockedApps()
      .map((a) => a.name)
      .slice(0, 3)
      .join(', ');

    if (Platform.OS !== 'web' && Notifications && blockedNames) {
      try {
        this.distractionWarningNotificationId =
          await Notifications.scheduleNotificationAsync({
            content: {
              title: '🛡️ Focus Shield Active!',
              body: `${blockedNames} are blocked. Return to Tilestreak to protect your ${this.currentHabitName} streak!`,
              sound: true,
              priority: Notifications.AndroidNotificationPriority.MAX,
            },
            trigger: null, // Send immediately
          });
      } catch (err) {
        console.warn('Failed to fire app blocker alert notification:', err);
      }
    }
  }

  /**
   * Called when app returns to foreground while focus session is running
   */
  public handleAppForeground(): { wasAway: boolean; awaySeconds: number } {
    if (!this.isFocusSessionActive || !this.isMasterEnabledState || !this.backgroundedAt) {
      this.backgroundedAt = null;
      return { wasAway: false, awaySeconds: 0 };
    }

    const awayDurationMs = Date.now() - this.backgroundedAt;
    const awaySeconds = Math.max(1, Math.round(awayDurationMs / 1000));
    this.backgroundedAt = null;

    return {
      wasAway: awaySeconds >= 3,
      awaySeconds,
    };
  }

  public isFocusActive(): boolean {
    return this.isFocusSessionActive;
  }
}

export const appBlockerService = new AppBlockerService();

