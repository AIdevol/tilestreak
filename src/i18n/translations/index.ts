import { SupportedLanguage, Translations } from '../types';
import { en } from './en';
import { hi } from './hi';
import { fr } from './fr';
import { bn } from './bn';
import { te } from './te';
import { mr } from './mr';
import { ta } from './ta';
import { gu } from './gu';
import { kn } from './kn';
import { ml } from './ml';
import { pa } from './pa';
import { or } from './or';

export const translations: Record<SupportedLanguage, Translations> = {
  en,
  hi,
  fr,
  bn,
  te,
  mr,
  ta,
  gu,
  kn,
  ml,
  pa,
  or,
};

/**
 * Get translation dictionary for given language code with fallback to English.
 */
export function getTranslations(lang: SupportedLanguage = 'en'): Translations {
  return translations[lang] || translations.en;
}

