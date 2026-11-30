import { SupportedLanguage } from '../core/domain/models/settings.model';

export type { SupportedLanguage };

export interface LanguageInfo {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
  region: 'India' | 'Global' | 'Europe';
  flag: string;
}

export interface Translations {
  common: {
    ok: string;
    cancel: string;
    save: string;
    delete: string;
    done: string;
    edit: string;
    back: string;
    close: string;
    continue: string;
    confirm: string;
    retry: string;
    search: string;
    loading: string;
    all: string;
  };
  days: {
    monday: string;
    tuesday: string;
    wednesday: string;
    thursday: string;
    friday: string;
    saturday: string;
    sunday: string;
    mon: string;
    tue: string;
    wed: string;
    thu: string;
    fri: string;
    sat: string;
    sun: string;
  };
  dashboard: {
    today: string;
    allHabits: string;
    activeHabits: string;
    archivedHabits: string;
    emptyTitle: string;
    emptySubtitle: string;
    createFirstHabit: string;
    addHabit: string;
    newHabit: string;
    reorderHabits: string;
    streakDays: string;
    bestStreak: string;
    currentStreak: string;
    completed: string;
    tilesCount: string;
    holdForFocus: string;
    completedToday: string;
    streakShieldActive: string;
    frozenToday: string;
  };
  habitForm: {
    createTitle: string;
    editTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    colorLabel: string;
    iconLabel: string;
    frequencyLabel: string;
    everyDay: string;
    specificDays: string;
    saveButton: string;
    deleteConfirm: string;
  };
  focus: {
    focusSession: string;
    startFocus: string;
    chooseDuration: string;
    soundscape: string;
    minutes: string;
    seconds: string;
    cancelFocus: string;
    cancelTitle: string;
    cancelDesc: string;
    delayActive: string;
    delayReady: string;
    keepFocusing: string;
    confirmCancel: string;
    whyCancelling: string;
    notesPlaceholder: string;
    lockdownActive: string;
    lockdownDesc: string;
    focusLockdown: string;
  };
  settings: {
    title: string;
    general: string;
    appearance: string;
    theme: string;
    language: string;
    localeTesting: string;
    weekStart: string;
    haptics: string;
    hapticsDesc: string;
    sounds: string;
    tileSound: string;
    tileSoundDesc: string;
    notifications: string;
    dailyCheckIn: string;
    dailyCheckInTime: string;
    backup: string;
    backupDesc: string;
    proStatus: string;
    upgradePro: string;
    about: string;
    rateApp: string;
    feedback: string;
    privacy: string;
    checkUpdates: string;
    version: string;
  };
  localeTesting: {
    title: string;
    subtitle: string;
    previewTitle: string;
    testNext: string;
    indianLanguages: string;
    globalLanguages: string;
    activeLocale: string;
    switchSuccess: string;
  };
}

