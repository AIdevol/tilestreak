import { useCallback, useMemo } from 'react';
import { SupportedLanguage, Translations } from './types';
import { SUPPORTED_LANGUAGES } from './languages';
import { getTranslations } from './translations';
import { useSettingsViewModel } from '../presentation/hooks/useSettingsViewModel';
import { hapticsService } from '../services/haptics';

export function useTranslation() {
  const { settings, setLanguage } = useSettingsViewModel();
  const currentCode = (settings.language || 'en') as SupportedLanguage;

  const currentStrings: Translations = useMemo(() => {
    return getTranslations(currentCode);
  }, [currentCode]);

  const currentLanguageInfo = useMemo(() => {
    return (
      SUPPORTED_LANGUAGES.find((l) => l.code === currentCode) ||
      SUPPORTED_LANGUAGES[0]
    );
  }, [currentCode]);

  /**
   * Helper function for key-path translation, e.g. t('dashboard.today')
   */
  const translateKey = useCallback(
    (keyPath: string, fallback?: string): string => {
      const parts = keyPath.split('.');
      let current: any = currentStrings;
      for (const part of parts) {
        if (current && typeof current === 'object' && part in current) {
          current = current[part];
        } else {
          return fallback || keyPath;
        }
      }
      return typeof current === 'string' ? current : fallback || keyPath;
    },
    [currentStrings]
  );

  /**
   * Cycle to next language for rapid in-app locale testing
   */
  const testNextLanguage = useCallback(() => {
    hapticsService.light();
    const currentIndex = SUPPORTED_LANGUAGES.findIndex((l) => l.code === currentCode);
    const nextIndex = (currentIndex + 1) % SUPPORTED_LANGUAGES.length;
    const nextLang = SUPPORTED_LANGUAGES[nextIndex].code;
    setLanguage(nextLang);
    return SUPPORTED_LANGUAGES[nextIndex];
  }, [currentCode, setLanguage]);

  return {
    t: currentStrings,
    translate: translateKey,
    currentLanguage: currentCode,
    currentLanguageInfo,
    setLanguage,
    languages: SUPPORTED_LANGUAGES,
    testNextLanguage,
  };
}

export * from './types';
export * from './languages';
export * from './translations';

