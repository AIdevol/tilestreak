import { Share } from 'react-native';
import { useStore } from '../store/useStore';
import { rescheduleAll } from './notifications';
import { syncWidgets } from './widgetSync';

export interface BackupData {
  version: number;
  exportedAt: string;
  habits: unknown[];
  completions: unknown[];
  reminders?: unknown[];
}

export async function exportBackup(): Promise<string> {
  const { habits, completions, reminders } = useStore.getState();
  const dateStr = new Date().toISOString().slice(0, 10);
  const data: BackupData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    habits,
    completions: Object.values(completions).flatMap((obj) => Object.values(obj)),
    reminders,
  };

  const jsonStr = JSON.stringify(data, null, 2);
  await Share.share({
    title: `Tilestreak-backup-${dateStr}.json`,
    message: jsonStr,
  });

  return jsonStr;
}

export function importBackup(data: any, mode: 'merge' | 'replace') {
  if (!data || typeof data !== 'object') {
    throw new Error('invalid');
  }
  if (typeof data.version !== 'number' || !Array.isArray(data.habits)) {
    throw new Error('invalid');
  }
  if (data.version > 1) {
    throw new Error('newer');
  }

  const { habits, completions } = data;
  const store = useStore.getState();

  if (mode === 'replace') {
    store.replaceWithBackup(habits, completions);
  } else {
    store.mergeWithBackup(habits, completions);
  }

  rescheduleAll().catch(() => {});
  syncWidgets();
}
