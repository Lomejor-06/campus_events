import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { LANGUAGES } from '../../i18n/languages';

const contactEmail = import.meta.env.VITE_CONTACT_EMAIL;
const contactPhone = import.meta.env.VITE_CONTACT_PHONE;

export function Footer() {
  const { t, i18n } = useTranslation();
  const { user, saveLanguage } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer mt-auto">
      <div className="container py-5">
        <div className="row g-4 g-lg-5">
          <div className="col-lg-4">
            <Link to="/" className="brand mb-3">
              <img src="/images/laspo.jpg" alt="" className="brand-crest" width={46} height={46} />
              <span>
                <span className="brand-name d-block">{t('meta.universityShort')}</span>
                <span className="brand-sub d-block">{t('meta.shortName')}</span>
              </span>
            </Link>
            <p className="mb-3">{t('footer.about')}</p>
            <p className="d-flex gap-2 mb-0">
              <i className="bi bi-geo-alt text-gold" aria-hidden="true" />
              <span>{t('footer.address')}</span>
            </p>
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <h3>{t('footer.explore')}</h3>
            <ul className="list-unstyled footer-links mb-0">
              <li><Link to="/events">{t('nav.events')}</Link></li>
              <li><Link to="/calendar">{t('nav.calendar')}</Link></li>
              <li><Link to="/about">{t('nav.about')}</Link></li>
              <li><Link to="/help">{t('nav.help')}</Link></li>
            </ul>
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <h3>{t('footer.account')}</h3>
            <ul className="list-unstyled footer-links mb-0">
              {user ? (
                <>
                  <li><Link to="/profile">{t('nav.profile')}</Link></li>
                  <li><Link to="/tickets">{t('nav.myTickets')}</Link></li>
                  <li><Link to="/saved">{t('nav.saved')}</Link></li>
                  <li><Link to="/notifications">{t('nav.notifications')}</Link></li>
                </>
              ) : (
                <>
                  <li><Link to="/login">{t('nav.signIn')}</Link></li>
                  <li><Link to="/register">{t('nav.signUp')}</Link></li>
                </>
              )}
            </ul>
          </div>

          <div className="col-md-4 col-lg-4">
            <h3>{t('footer.support')}</h3>
            <ul className="list-unstyled footer-links mb-4">
              {contactEmail && (
                <li>
                  <a href={`mailto:${contactEmail}`}>
                    <i className="bi bi-envelope me-2" aria-hidden="true" />
                    {contactEmail}
                  </a>
                </li>
              )}
              {contactPhone && (
                <li>
                  <a href={`tel:${contactPhone.replace(/\s+/g, '')}`}>
                    <i className="bi bi-telephone me-2" aria-hidden="true" />
                    {contactPhone}
                  </a>
                </li>
              )}
              <li>
                <a href="https://lasustech.edu.ng" target="_blank" rel="noreferrer">
                  <i className="bi bi-globe2 me-2" aria-hidden="true" />
                  lasustech.edu.ng
                </a>
              </li>
              <li><Link to="/terms">{t('footer.terms')}</Link></li>
              <li><Link to="/privacy">{t('footer.privacy')}</Link></li>
            </ul>
            <div className="d-flex flex-wrap gap-2" aria-label={t('nav.language')}>
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  lang={lang.code}
                  onClick={() => void saveLanguage(lang.code)}
                  className={`btn btn-sm ${i18n.language === lang.code ? 'btn-gold' : 'btn-ghost-light'}`}
                  aria-pressed={i18n.language === lang.code}
                >
                  {lang.native}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container py-3 d-flex flex-column flex-md-row justify-content-between gap-2">
          <span>{t('footer.rights', { year })}</span>
          <span>{t('footer.project')}</span>
        </div>
      </div>
    </footer>
  );
}
