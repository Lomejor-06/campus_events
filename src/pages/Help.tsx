import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { PageBand, PageBody } from '../components/layout/PageBand';

type FaqKey = 'register' | 'ticket' | 'cancel' | 'full' | 'lecturer' | 'create' | 'venue' | 'checkin' | 'language' | 'password';

const GROUPS: { key: 'students' | 'lecturers' | 'general'; icon: string; items: FaqKey[] }[] = [
  { key: 'students', icon: 'bi-mortarboard', items: ['register', 'ticket', 'cancel', 'full'] },
  { key: 'lecturers', icon: 'bi-person-workspace', items: ['lecturer', 'create', 'venue', 'checkin'] },
  { key: 'general', icon: 'bi-info-circle', items: ['language', 'password'] },
];

const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL?.trim();
const CONTACT_PHONE = import.meta.env.VITE_CONTACT_PHONE?.trim();

export default function Help() {
  const { t } = useTranslation();
  const [open, setOpen] = useState<FaqKey | null>('register');
  useDocumentTitle(t('help.title'));

  return (
    <>
      <PageBand title={t('help.title')} lead={t('help.lead')} crumbs={[{ label: t('nav.help') }]} />
      <PageBody>
        <div className="row g-4">
          <div className="col-lg-8 d-grid gap-4">
            {GROUPS.map((group) => (
              <section key={group.key} aria-labelledby={`faq-${group.key}`}>
                <h2 className="h5 fw-bold d-flex align-items-center gap-2 mb-3" id={`faq-${group.key}`}>
                  <i className={`bi ${group.icon} text-primary`} aria-hidden="true" />
                  {t(`help.groups.${group.key}`)}
                </h2>
                <div className="accordion surface overflow-hidden">
                  {group.items.map((item) => {
                    const expanded = open === item;
                    return (
                      <div className="accordion-item border-0 border-bottom" key={item}>
                        <h3 className="accordion-header">
                          <button
                            type="button"
                            className={`accordion-button${expanded ? '' : ' collapsed'}`}
                            aria-expanded={expanded}
                            aria-controls={`faq-${item}-answer`}
                            id={`faq-${item}`}
                            onClick={() => setOpen(expanded ? null : item)}
                          >
                            {t(`help.faq.${item}.q`)}
                          </button>
                        </h3>
                        <div id={`faq-${item}-answer`} role="region" aria-labelledby={`faq-${item}`} className={`accordion-collapse collapse${expanded ? ' show' : ''}`}>
                          <div className="accordion-body text-secondary">{t(`help.faq.${item}.a`)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <div className="col-lg-4">
            <div className="sticky-aside d-grid gap-4">
              <div className="surface overflow-hidden">
                <div className="bg-navy text-white p-4">
                  <span className="icon-tile gold mb-3">
                    <i className="bi bi-headset" aria-hidden="true" />
                  </span>
                  <h2 className="h5 text-white mb-1">{t('help.contact.title')}</h2>
                  <p className="small text-white-50 mb-0">{t('help.contact.text')}</p>
                </div>
                <div className="p-4 d-grid gap-2">
                  {CONTACT_EMAIL && (
                    <a href={`mailto:${CONTACT_EMAIL}`} className="btn btn-primary">
                      <i className="bi bi-envelope me-2" aria-hidden="true" />
                      {t('help.contact.email')}
                    </a>
                  )}
                  {CONTACT_PHONE && (
                    <a href={`tel:${CONTACT_PHONE.replace(/\s+/g, '')}`} className="btn btn-light">
                      <i className="bi bi-telephone me-2" aria-hidden="true" />
                      {t('help.contact.call')}
                    </a>
                  )}
                  <div className="d-flex gap-2 small text-secondary">
                    <i className="bi bi-geo-alt" aria-hidden="true" />
                    <span>{t('footer.address')}</span>
                  </div>
                </div>
              </div>

              <nav className="surface p-2" aria-label={t('footer.support')}>
                {[
                  { to: '/about', label: t('nav.about'), icon: 'bi-info-circle' },
                  { to: '/terms', label: t('footer.terms'), icon: 'bi-file-text' },
                  { to: '/privacy', label: t('footer.privacy'), icon: 'bi-shield-check' },
                ].map((link) => (
                  <Link key={link.to} to={link.to} className="d-flex align-items-center gap-3 p-3 rounded-3 text-body text-decoration-none surface-hover">
                    <i className={`bi ${link.icon} text-primary`} aria-hidden="true" />
                    <span className="flex-grow-1 fw-semibold">{link.label}</span>
                    <i className="bi bi-chevron-right small text-secondary" aria-hidden="true" />
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        </div>
      </PageBody>
    </>
  );
}
