import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en';
import pcm from './locales/pcm';
import yo from './locales/yo';
import ig from './locales/ig';
import ha from './locales/ha';
import { LANGUAGE_CODES, isLanguageCode } from './languages';
import type { LanguageCode } from '../types';

const STORAGE_KEY = 'campus.language';

function readStoredLanguage(): LanguageCode | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem('language');
    return isLanguageCode(stored) ? stored : null;
  } catch {
    return null;
  }
}

function detectLanguage(): LanguageCode {
  const stored = readStoredLanguage();
  if (stored) return stored;
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag.toLowerCase().split('-')[0];
    if (isLanguageCode(base)) return base;
  }
  return 'en';
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    pcm: { translation: pcm },
    yo: { translation: yo },
    ig: { translation: ig },
    ha: { translation: ha },
  },
  lng: detectLanguage(),
  fallbackLng: 'en',
  supportedLngs: LANGUAGE_CODES,
  interpolation: { escapeValue: false },
  returnNull: false,
});

function applyLanguage(code: string) {
  document.documentElement.lang = code;
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // Private browsing: the choice just won't be remembered.
  }
}

applyLanguage(i18n.language);
i18n.on('languageChanged', applyLanguage);

export function setLanguage(code: LanguageCode) {
  return i18n.changeLanguage(code);
}

export function currentLanguage(): LanguageCode {
  return isLanguageCode(i18n.language) ? i18n.language : 'en';
}

export default i18n;
