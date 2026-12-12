import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/auth';
import { LANGUAGES, NIGERIAN_LANGUAGE_COUNT } from '../i18n/languages';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { PageBand, PageBody } from '../components/layout/PageBand';

const FEATURES = [
  { key: 'discover', icon: 'bi-calendar3', tone: '' },
  { key: 'register', icon: 'bi-person-check', tone: 'green' },
  { key: 'tickets', icon: 'bi-qr-code-scan', tone: 'navy' },
  { key: 'schedule', icon: 'bi-geo-alt', tone: 'gold' },
  { key: 'notify', icon: 'bi-bell', tone: 'amber' },
  { key: 'language', icon: 'bi-translate', tone: 'red' },
] as const;

const ROLES = [
  { key: 'student', icon: 'bi-mortarboard' },
  { key: 'staff', icon: 'bi-person-workspace' },
  { key: 'admin', icon: 'bi-shield-check' },
] as const;

const STACK = [
  { key: 'frontend', icon: 'bi-window-stack' },
  { key: 'backend', icon: 'bi-database' },
  { key: 'security', icon: 'bi-shield-lock' },
  { key: 'hosting', icon: 'bi-cloud-check' },
] as const;

export default function About() {
  const { t, i18n } = useTranslation();
  const { saveLanguage } = useAuth();
  useDocumentTitle(t('about.title'));

  return (
    <>
      <PageBand eyebrow={t('meta.university')} title={t('about.title')} lead={t('about.lead')} crumbs={[{ label: t('nav.about') }]} />
      <PageBody>
        <div className="row g-4">
          <div className="col-lg-8 d-grid gap-4">
            <section className="surface p-4 p-md-5">
              <h2 className="section-title">{t('about.mission.title')}</h2>
              <div className="divider-gold my-3" />
              <p className="prose mb-0">{t('about.mission.text', { total: NIGERIAN_LANGUAGE_COUNT })}</p>
            </section>

            <section aria-labelledby="about-features">
              <h2 className="section-title mb-3" id="about-features">
                {t('about.features.title')}
              </h2>
              <div className="row g-3">
                {FEATURES.map((f) => (
                  <div className="col-md-6" key={f.key}>
                    <div className="surface feature-card">
                      <span className={`icon-tile ${f.tone}`}>
                        <i className={`bi ${f.icon}`} aria-hidden="true" />
                      </span>
                      <h3>{t(`about.features.items.${f.key}.title`, { total: NIGERIAN_LANGUAGE_COUNT })}</h3>
                      <p>{t(`about.features.items.${f.key}.text`)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="surface p-4 p-md-5">
              <h2 className="section-title">{t('about.roles.title')}</h2>
              <div className="divider-gold my-3" />
              <div className="d-grid gap-3">
                {ROLES.map((r) => (
                  <div className="d-flex gap-3" key={r.key}>
                    <span className="icon-tile">
                      <i className={`bi ${r.icon}`} aria-hidden="true" />
                    </span>
                    <div>
                      <div className="fw-bold">{t(`roles.${r.key}`)}</div>
                      <p className="text-secondary mb-0">{t(`about.roles.${r.key}`)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="surface p-4 p-md-5">
              <h2 className="section-title">{t('about.architecture.title')}</h2>
              <div className="divider-gold my-3" />
              <p className="text-secondary">{t('about.architecture.text')}</p>
              <div className="row g-3 mt-1">
                {STACK.map((s) => (
                  <div className="col-sm-6" key={s.key}>
                    <div className="d-flex gap-3 align-items-center surface-muted rounded-4 p-3 h-100">
                      <i className={`bi ${s.icon} fs-4 text-primary`} aria-hidden="true" />
                      <span className="small fw-semibold">{t(`about.architecture.items.${s.key}`)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="col-lg-4">
            <div className="sticky-aside d-grid gap-4">
              <div className="surface overflow-hidden text-center">
                <div className="bg-navy text-white p-4">
                  <img src="/images/laspo.jpg" alt="" width={96} height={96} className="rounded-circle bg-white p-1 mb-3" style={{ objectFit: 'contain' }} />
                  <div className="font-display fs-5">{t('meta.university')}</div>
                  <div className="small text-white-50 mt-1">{t('meta.location')}</div>
                </div>
                <div className="p-4 text-start">
                  <h2 className="h6 fw-bold">{t('about.project.title')}</h2>
                  <p className="small text-secondary mb-0">{t('about.project.text')}</p>
                </div>
              </div>

              <div className="surface p-4">
                <h2 className="h6 fw-bold">{t('languages.title')}</h2>
                <p className="small text-secondary">{t('languages.hint')}</p>
                <div className="d-flex flex-wrap gap-2">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      lang={l.code}
                      className={`btn btn-sm ${i18n.resolvedLanguage === l.code ? 'btn-navy' : 'btn-light'}`}
                      aria-pressed={i18n.resolvedLanguage === l.code}
                      onClick={() => void saveLanguage(l.code)}
                    >
                      {l.native}
                    </button>
                  ))}
                </div>
                <p className="small text-secondary mt-3 mb-1">{t('languages.reviewNote')}</p>
                <p className="small text-secondary mb-0">{t('languages.draftNote')}</p>
              </div>

              <Link to="/help" className="surface surface-hover p-4 d-flex align-items-center gap-3 text-decoration-none text-body">
                <span className="icon-tile gold">
                  <i className="bi bi-question-circle" aria-hidden="true" />
                </span>
                <span className="fw-semibold flex-grow-1">{t('help.title')}</span>
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </PageBody>
    </>
  );
}
