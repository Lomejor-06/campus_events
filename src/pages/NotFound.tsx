import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export default function NotFound() {
  const { t } = useTranslation();
  useDocumentTitle(t('notFound.title'));
  return (
    <section className="container text-center py-5 my-lg-5">
      <div className="font-display text-gold" style={{ fontSize: 'clamp(5rem, 16vw, 9rem)', lineHeight: 1 }} aria-hidden="true">
        {t('notFound.code')}
      </div>
      <div className="divider-gold mx-auto my-4" />
      <h1 className="h2">{t('notFound.title')}</h1>
      <p className="text-secondary lead mx-auto" style={{ maxWidth: '32rem' }}>
        {t('notFound.text')}
      </p>
      <div className="d-flex gap-2 justify-content-center flex-wrap mt-4">
        <Link to="/" className="btn btn-primary btn-lg">
          <i className="bi bi-house-door me-2" aria-hidden="true" />
          {t('common.goHome')}
        </Link>
        <Link to="/events" className="btn btn-light btn-lg">
          <i className="bi bi-calendar-event me-2" aria-hidden="true" />
          {t('common.browseEvents')}
        </Link>
      </div>
    </section>
  );
}
