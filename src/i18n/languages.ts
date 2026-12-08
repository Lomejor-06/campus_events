import type { LanguageCode } from '../types';

export interface LanguageInfo {
  code: LanguageCode;
  /** The language's name in the language itself. */
  native: string;
  /** The language's name in English. */
  english: string;
  /** A short greeting, shown on the home and sign-in pages. */
  greeting: string;
}

export const LANGUAGES: LanguageInfo[] = [
  { code: 'en', native: 'English', english: 'English', greeting: 'Welcome' },
  { code: 'pcm', native: 'Naijá', english: 'Nigerian Pidgin', greeting: 'Una welcome!' },
  { code: 'yo', native: 'Yorùbá', english: 'Yoruba', greeting: 'Ẹ káàbọ̀' },
  { code: 'ig', native: 'Igbo', english: 'Igbo', greeting: 'Nnọọ' },
  { code: 'ha', native: 'Hausa', english: 'Hausa', greeting: 'Barka da zuwa' },
];

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);

export function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === 'string' && (LANGUAGE_CODES as string[]).includes(value);
}

export function languageInfo(code: string | null | undefined): LanguageInfo {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}
