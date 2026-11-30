import * as Updates from 'expo-updates';

export interface UpdateCheckResult {
  isEnabled: boolean;
  isAvailable: boolean;
  message: string;
  updateId?: string;
}

export const updateService = {
  /**
   * Whether OTA updates are active (true in production/preview standalone builds).
   */
  isEnabled(): boolean {
    return Updates.isEnabled;
  },

  /**
   * Get the current update channel (e.g. 'production', 'preview', or null in dev).
   */
  getChannel(): string | null {
    return Updates.channel ?? null;
  },

  /**
   * Get the current runtime version or app version.
   */
  getRuntimeVersion(): string | null {
    return Updates.runtimeVersion ?? null;
  },

  /**
   * Get the active update ID if this build is running an OTA bundle.
   */
  getUpdateId(): string | null {
    return Updates.updateId ?? null;
  },

  /**
   * Manually check for an over-the-air update.
   */
  async checkForUpdate(): Promise<UpdateCheckResult> {
    if (!Updates.isEnabled) {
      return {
        isEnabled: false,
        isAvailable: false,
        message: 'Live updates are active in published EAS builds.',
      };
    }

    try {
      const check = await Updates.checkForUpdateAsync();
      if (check.isAvailable) {
        return {
          isEnabled: true,
          isAvailable: true,
          message: 'A new update is available!',
          updateId: check.manifest?.id,
        };
      }
      return {
        isEnabled: true,
        isAvailable: false,
        message: 'Your app is up to date.',
      };
    } catch (error) {
      return {
        isEnabled: true,
        isAvailable: false,
        message: error instanceof Error ? error.message : 'Failed to check for updates.',
      };
    }
  },

  /**
   * Download and apply the update immediately, restarting the app.
   */
  async fetchAndApplyUpdate(): Promise<boolean> {
    if (!Updates.isEnabled) {
      return false;
    }

    try {
      const fetchResult = await Updates.fetchUpdateAsync();
      if (fetchResult.isNew) {
        await Updates.reloadAsync();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  },
};

