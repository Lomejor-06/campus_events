import i18n, { type Resource } from 'i18next';
import { initReactI18next } from 'react-i18next';
import en, { type Translation } from './locales/en';
import { LANGUAGE_CODES, isLanguageCode } from './languages';
import type { LanguageCode } from '../types';

const STORAGE_KEY = 'campus.language';

// English is built in (it is also the fallback for any missing text). Every
// other language is its own small file, downloaded the first time it is used.
const loaders = import.meta.glob<Translation>(['./locales/*.ts', '!./locales/en.ts'], { import: 'default' });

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

async function fetchTranslation(code: LanguageCode): Promise<Translation | null> {
  const load = loaders[`./locales/${code}.ts`];
  return load ? load() : null;
}

function applyLanguage(code: string) {
  document.documentElement.lang = code;
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // Private browsing: the choice just won't be remembered.
  }
}

/** Resolves once the starting language is loaded. Render the app after this. */
export const i18nReady: Promise<void> = (async () => {
  const wanted = detectLanguage();
  const resources: Resource = { en: { translation: en } };
  if (wanted !== 'en') {
    try {
      const strings = await fetchTranslation(wanted);
      if (strings) resources[wanted] = { translation: strings };
    } catch {
      // Offline or a failed download: start in English instead.
    }
  }

  await i18n.use(initReactI18next).init({
    resources,
    lng: resources[wanted] ? wanted : 'en',
    fallbackLng: 'en',
    supportedLngs: LANGUAGE_CODES,
    partialBundledLanguages: true,
    interpolation: { escapeValue: false },
    returnNull: false,
  });

  applyLanguage(i18n.language);
  i18n.on('languageChanged', applyLanguage);
})();

/** Downloads a language if needed, then switches the whole site to it. */
export async function setLanguage(code: LanguageCode) {
  if (code !== 'en' && !i18n.hasResourceBundle(code, 'translation')) {
    let strings: Translation | null = null;
    try {
      strings = await fetchTranslation(code);
    } catch {
      return; // Could not download it (offline): keep the current language.
    }
    if (!strings) return;
    i18n.addResourceBundle(code, 'translation', strings, true, true);
  }
  await i18n.changeLanguage(code);
}

export function currentLanguage(): LanguageCode {
  return isLanguageCode(i18n.language) ? i18n.language : 'en';
}

export default i18n;
