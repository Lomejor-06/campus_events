import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { PageBand, PageBody } from '../components/layout/PageBand';

const TERMS = ['use', 'accounts', 'registration', 'organisers', 'conduct', 'changes'] as const;
const PRIVACY = ['collect', 'use', 'share', 'security', 'rights'] as const;

/** Terms of Use and Privacy Policy share one layout. */
export default function Legal({ kind }: { kind: 'terms' | 'privacy' }) {
  const { t } = useTranslation();
  const sections =
    kind === 'terms'
      ? TERMS.map((key) => ({ key, title: t(`terms.sections.${key}.title`), text: t(`terms.sections.${key}.text`) }))
      : PRIVACY.map((key) => ({ key, title: t(`privacy.sections.${key}.title`), text: t(`privacy.sections.${key}.text`) }));
  const title = t(`${kind}.title`);
  useDocumentTitle(title);

  return (
    <>
      <PageBand title={title} lead={t(`${kind}.updated`)} crumbs={[{ label: title }]} />
      <PageBody>
        <div className="row g-4">
          <div className="col-lg-3 d-none d-lg-block">
            <nav className="sticky-aside surface p-3" aria-label={title}>
              <ol className="list-unstyled small mb-0 d-grid gap-1">
                {sections.map((s, i) => (
                  <li key={s.key}>
                    <a href={`#${s.key}`} className="d-flex gap-2 p-2 rounded-3 text-body text-decoration-none surface-hover">
                      <span className="text-secondary fw-bold">{i + 1}.</span>
                      {s.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
          <div className="col-lg-9">
            <article className="surface p-4 p-md-5">
              {sections.map((s, i) => (
                <section key={s.key} id={s.key} className={i > 0 ? 'mt-4 pt-4 border-top' : ''} style={{ scrollMarginTop: 'calc(var(--header-h) + 1.5rem)' }}>
                  <h2 className="h5 fw-bold">
                    <span className="text-gold-dark me-2">{i + 1}.</span>
                    {s.title}
                  </h2>
                  <p className="text-secondary mb-0" style={{ lineHeight: 1.75 }}>
                    {s.text}
                  </p>
                </section>
              ))}
            </article>
            <div className="d-flex flex-wrap gap-3 mt-4 small">
              <Link to={kind === 'terms' ? '/privacy' : '/terms'}>{kind === 'terms' ? t('footer.privacy') : t('footer.terms')}</Link>
              <Link to="/help">{t('nav.help')}</Link>
            </div>
          </div>
        </div>
      </PageBody>
    </>
  );
}
