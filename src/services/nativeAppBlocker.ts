import { NativeModules, Platform } from 'react-native';

const { TilestreakAppBlocker } = NativeModules;

export interface InstalledAppInfo {
  packageName: string;
  appName: string;
  iconUri: string;
}

export interface NativeAppBlockerStatus {
  isSupported: boolean;
  isAccessibilityEnabled: boolean;
  isOverlayGranted: boolean;
  isLockdownActive: boolean;
}

export const nativeAppBlocker = {
  isSupported(): boolean {
    return Platform.OS === 'android' && Boolean(TilestreakAppBlocker);
  },

  async isAccessibilityServiceEnabled(): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      return await TilestreakAppBlocker.isAccessibilityServiceEnabled();
    } catch (err) {
      console.warn('Failed to check accessibility status:', err);
      return false;
    }
  },

  async openAccessibilitySettings(): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      return await TilestreakAppBlocker.openAccessibilitySettings();
    } catch (err) {
      console.warn('Failed to open accessibility settings:', err);
      return false;
    }
  },

  async openAppDetailsSettings(): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      return await TilestreakAppBlocker.openAppDetailsSettings();
    } catch (err) {
      console.warn('Failed to open app details settings:', err);
      return false;
    }
  },

  async isOverlayPermissionGranted(): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      return await TilestreakAppBlocker.isOverlayPermissionGranted();
    } catch (err) {
      console.warn('Failed to check overlay status:', err);
      return false;
    }
  },

  async openOverlaySettings(): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      return await TilestreakAppBlocker.openOverlaySettings();
    } catch (err) {
      console.warn('Failed to open overlay settings:', err);
      return false;
    }
  },

  async isUsageAccessGranted(): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      return await TilestreakAppBlocker.isUsageAccessGranted();
    } catch {
      return false;
    }
  },

  async openUsageAccessSettings(): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      return await TilestreakAppBlocker.openUsageAccessSettings();
    } catch {
      return false;
    }
  },

  async bringAppToFront(deepLinkUrl?: string): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      return await TilestreakAppBlocker.bringAppToFront(deepLinkUrl || '');
    } catch (err) {
      console.warn('Failed to bring app to front:', err);
      return false;
    }
  },

  async startFocusLockdown(
    blockedAppIds: string[],
    habitName: string,
    endsAtMillis?: number
  ): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      const targetEnd = endsAtMillis ?? Date.now() + 25 * 60 * 1000;
      return await TilestreakAppBlocker.startFocusLockdown(
        blockedAppIds,
        habitName,
        targetEnd
      );
    } catch (err) {
      console.warn('Native blocker startFocusLockdown error:', err);
      return false;
    }
  },

  async stopFocusLockdown(): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      return await TilestreakAppBlocker.stopFocusLockdown();
    } catch (err) {
      console.warn('Native blocker stopFocusLockdown error:', err);
      return false;
    }
  },

  async isLockdownActive(): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      return await TilestreakAppBlocker.isLockdownActive();
    } catch {
      return false;
    }
  },

  async getBlockedPackages(): Promise<string[]> {
    if (!this.isSupported()) return [];
    try {
      return await TilestreakAppBlocker.getBlockedPackages();
    } catch {
      return [];
    }
  },

  async getInstalledApps(): Promise<InstalledAppInfo[]> {
    if (!this.isSupported()) return [];
    try {
      return await TilestreakAppBlocker.getInstalledApps();
    } catch (err) {
      console.warn('Failed to get installed apps:', err);
      return [];
    }
  },

  async getInstalledAppIcon(packageName: string): Promise<string | null> {
    if (!this.isSupported()) return null;
    try {
      return await TilestreakAppBlocker.getInstalledAppIcon(packageName);
    } catch {
      return null;
    }
  },

  async getLastBlockedEvent(): Promise<{ package: string; app: string; timestamp: number } | null> {
    if (!this.isSupported()) return null;
    try {
      const res = await TilestreakAppBlocker.getLastBlockedEvent();
      if (res && res.package) {
        return res;
      }
      return null;
    } catch {
      return null;
    }
  },

  async clearLastBlockedEvent(): Promise<void> {
    if (!this.isSupported()) return;
    try {
      await TilestreakAppBlocker.clearLastBlockedEvent();
    } catch {
      // ignore
    }
  },
};

