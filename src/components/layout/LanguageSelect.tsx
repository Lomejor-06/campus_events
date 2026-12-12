import type { SelectHTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';
import { MAIN_LANGUAGES, MORE_LANGUAGES, isLanguageCode, type LanguageInfo } from '../../i18n/languages';
import type { LanguageCode } from '../../types';

interface Props extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'> {
  value: string;
  onChange: (code: LanguageCode) => void;
}

/** A language picker with the main languages first and the others in their own group. */
export function LanguageSelect({ value, onChange, className = 'form-select', ...rest }: Props) {
  const { t } = useTranslation();

  const option = (lang: LanguageInfo) => {
    const name = lang.native === lang.english ? lang.native : `${lang.native} — ${lang.english}`;
    return (
      <option key={lang.code} value={lang.code}>
        {lang.draft ? `${name} (${t('languages.draft')})` : name}
      </option>
    );
  };

  return (
    <select
      {...rest}
      className={className}
      value={value}
      onChange={(e) => {
        if (isLanguageCode(e.target.value)) onChange(e.target.value);
      }}
    >
      <optgroup label={t('languages.groupMain')}>{MAIN_LANGUAGES.map(option)}</optgroup>
      <optgroup label={t('languages.groupMore')}>{MORE_LANGUAGES.map(option)}</optgroup>
    </select>
  );
}
