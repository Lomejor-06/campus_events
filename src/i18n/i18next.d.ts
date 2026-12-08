import 'i18next';
import type { Translation } from './locales/en';

// Makes t('some.key') a type error when the key does not exist in English.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: {
      translation: Translation;
    };
    returnNull: false;
  }
}
