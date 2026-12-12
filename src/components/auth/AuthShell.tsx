import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, NIGERIAN_LANGUAGE_COUNT } from '../../i18n/languages';

/** Two-column layout for sign-in pages: campus photo on the left, the form on the right. */
export function AuthShell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="auth-wrap">
      <aside className="auth-aside">
        <div>
          <div className="d-flex align-items-center gap-3 mb-5">
            <img src="/images/laspo.jpg" alt="" width={56} height={56} className="rounded-circle bg-white p-1" />
            <div>
              <div className="font-display fs-4 fw-bold text-white lh-1">{t('meta.universityShort')}</div>
              <div className="small-caps text-gold mt-1">{t('meta.shortName')}</div>
            </div>
          </div>
          <h2 className="mb-3">{t('auth.aside.title')}</h2>
          <p className="text-white-50 fs-5 mb-4" style={{ maxWidth: '30rem' }}>
            {t('auth.aside.text')}
          </p>
          <ul className="list-unstyled d-grid gap-3 mb-0">
            {(['tickets', 'alerts', 'language'] as const).map((key) => (
              <li key={key} className="d-flex align-items-center gap-3">
                <span className="icon-tile gold" style={{ width: '2.2rem', height: '2.2rem', fontSize: '1rem' }}>
                  <i className={`bi ${key === 'tickets' ? 'bi-qr-code' : key === 'alerts' ? 'bi-bell' : 'bi-translate'}`} aria-hidden="true" />
                </span>
                <span>{t(`auth.aside.points.${key}`, { total: NIGERIAN_LANGUAGE_COUNT })}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="greeting-cloud mt-5">
          {LANGUAGES.map((lang) => (
            <span key={lang.code} lang={lang.code}>
              {lang.greeting}
            </span>
          ))}
        </div>
      </aside>
      <div className="auth-main">
        <div className={`auth-card${wide ? ' wide' : ''}`}>{children}</div>
      </div>
    </div>
  );
}
