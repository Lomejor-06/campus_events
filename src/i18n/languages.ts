import type { LanguageCode } from '../types';

export interface LanguageInfo {
  code: LanguageCode;
  /** The language's name in the language itself. */
  native: string;
  /** The language's name in English. */
  english: string;
  /** A short greeting, shown on the home and sign-in pages. */
  greeting: string;
  /** "main" languages are listed first; the others under "More Nigerian languages". */
  group: 'main' | 'more';
  /** A first translation that native speakers have not checked yet. Shown with a "Draft" label. */
  draft?: boolean;
}

export const LANGUAGES: LanguageInfo[] = [
  { code: 'en', native: 'English', english: 'English', greeting: 'Welcome', group: 'main' },
  { code: 'pcm', native: 'Naijá', english: 'Nigerian Pidgin', greeting: 'Una welcome!', group: 'main' },
  { code: 'yo', native: 'Yorùbá', english: 'Yoruba', greeting: 'Ẹ káàbọ̀', group: 'main' },
  { code: 'ig', native: 'Igbo', english: 'Igbo', greeting: 'Nnọọ', group: 'main' },
  { code: 'ha', native: 'Hausa', english: 'Hausa', greeting: 'Barka da zuwa', group: 'main' },

  { code: 'bin', native: 'Ẹ̀dó', english: 'Edo (Bini)', greeting: 'Obokhian', group: 'more', draft: true },
  { code: 'efi', native: 'Efịk', english: 'Efik', greeting: 'Mesiere', group: 'more', draft: true },
  { code: 'ff', native: 'Fulfulde', english: 'Fulfulde (Fula)', greeting: 'On jaɓɓaama', group: 'more', draft: true },
  { code: 'guw', native: 'Gungbe', english: 'Gun (Egun)', greeting: 'Mì kuavọ', group: 'more', draft: true },
  { code: 'ibb', native: 'Ibibio', english: 'Ibibio', greeting: 'Amedi', group: 'more', draft: true },
  { code: 'igl', native: 'Igala', english: 'Igala', greeting: 'Olaule', group: 'more', draft: true },
  { code: 'ijc', native: 'Izon', english: 'Ijaw (Izon)', greeting: 'Doo', group: 'more', draft: true },
  { code: 'kaj', native: 'Jju', english: 'Jju (Kaje)', greeting: 'Du̱ryem Jju', group: 'more', draft: true },
  { code: 'knc', native: 'Kanuri', english: 'Kanuri', greeting: 'Wushe wushe', group: 'more', draft: true },
  { code: 'nup', native: 'Nupe', english: 'Nupe', greeting: 'Kube ebo e', group: 'more', draft: true },
  { code: 'ann', native: 'Obolo', english: 'Obolo', greeting: 'Onu', group: 'more', draft: true },
  { code: 'tiv', native: 'Tiv', english: 'Tiv', greeting: 'M sugh u', group: 'more', draft: true },
  { code: 'kcg', native: 'Tyap', english: 'Tyap (Katab)', greeting: 'Foo ang ma̱ng bai hu', group: 'more', draft: true },
  { code: 'urh', native: 'Urhobo', english: 'Urhobo', greeting: 'Migwo', group: 'more', draft: true },
];

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);

export const MAIN_LANGUAGES = LANGUAGES.filter((l) => l.group === 'main');
export const MORE_LANGUAGES = LANGUAGES.filter((l) => l.group === 'more');

/** How many Nigerian languages the site speaks (everything except English). */
export const NIGERIAN_LANGUAGE_COUNT = LANGUAGES.filter((l) => l.code !== 'en').length;

export function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === 'string' && (LANGUAGE_CODES as string[]).includes(value);
}

export function languageInfo(code: string | null | undefined): LanguageInfo {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}
