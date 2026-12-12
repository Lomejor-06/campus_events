import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { MAIN_LANGUAGES, MORE_LANGUAGES, languageInfo, type LanguageInfo } from '../../i18n/languages';
import { Dropdown } from '../ui/Dropdown';

interface Props {
  /** "topbar" is the small link-style button; "button" is a regular outlined button. */
  variant?: 'topbar' | 'button';
  align?: 'start' | 'end';
}

export function LanguageSwitcher({ variant = 'topbar', align = 'end' }: Props) {
  const { t, i18n } = useTranslation();
  const { saveLanguage } = useAuth();
  const current = languageInfo(i18n.language);

  const option = (lang: LanguageInfo) => {
    const active = lang.code === current.code;
    return (
      <button
        key={lang.code}
        type="button"
        role="menuitemradio"
        aria-checked={active}
        className={`dropdown-item${active ? ' active' : ''}`}
        onClick={() => void saveLanguage(lang.code)}
      >
        <span className="lang-option">
          <span className="lang-code" aria-hidden="true">{lang.code}</span>
          <span className="flex-grow-1 min-w-0">
            <span className="lang-native d-block" lang={lang.code}>{lang.native}</span>
            <span className="lang-english d-block">{lang.english}</span>
          </span>
          {lang.draft && <span className="lang-draft">{t('languages.draft')}</span>}
          {active && <i className="bi bi-check2" aria-hidden="true" />}
        </span>
      </button>
    );
  };

  return (
    <Dropdown
      align={align}
      ariaLabel={`${t('nav.language')}: ${current.native}`}
      buttonClassName={variant === 'topbar' ? 'lang-toggle' : 'btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-2'}
      menuClassName="lang-menu"
      label={
        <>
          <i className="bi bi-translate" aria-hidden="true" />
          <span>{current.native}</span>
          <i className="bi bi-chevron-down small opacity-75" aria-hidden="true" />
        </>
      }
    >
      <h6 className="dropdown-header">{t('languages.groupMain')}</h6>
      <div className="lang-grid" role="group" aria-label={t('languages.groupMain')}>
        {MAIN_LANGUAGES.map(option)}
      </div>
      <hr className="dropdown-divider" />
      <h6 className="dropdown-header">{t('languages.groupMore')}</h6>
      <div className="lang-grid" role="group" aria-label={t('languages.groupMore')}>
        {MORE_LANGUAGES.map(option)}
      </div>
      <p className="lang-note">
        <i className="bi bi-info-circle me-1" aria-hidden="true" />
        {t('languages.draftNote')}
      </p>
    </Dropdown>
  );
}
