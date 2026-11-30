import { appBlockerService } from './appBlockerService';

export interface FocusBlocker {
  isSupported(): boolean;
  hasPermission(): Promise<boolean>;
  requestPermission(): Promise<boolean>;
  pickApps(): Promise<number>;
  start(endsAt: number, habitName?: string): Promise<void>;
  stop(): Promise<void>;
}

export class NativeFocusBlocker implements FocusBlocker {
  isSupported(): boolean {
    return true;
  }

  async hasPermission(): Promise<boolean> {
    return true;
  }

  async requestPermission(): Promise<boolean> {
    return true;
  }

  async pickApps(): Promise<number> {
    return appBlockerService.getBlockedAppIds().length;
  }

  async start(endsAt: number, habitName = 'Focus'): Promise<void> {
    await appBlockerService.startFocusLockdown(habitName, endsAt);
  }

  async stop(): Promise<void> {
    await appBlockerService.stopFocusLockdown();
  }
}

export const focusBlocker: FocusBlocker = new NativeFocusBlocker();
