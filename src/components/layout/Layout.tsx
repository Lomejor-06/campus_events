import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { isLocalDatabase } from '../../lib/supabase';
import { PageLoader } from '../ui/States';
import { Footer } from './Footer';
import { Header, Topbar } from './Header';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

export function Layout() {
  const { t } = useTranslation();
  return (
    <div className="d-flex flex-column min-vh-100">
      <a href="#main" className="skip-link">
        {t('nav.skipToContent')}
      </a>
      <ScrollToTop />
      <Topbar />
      <Header />
      <main id="main" className="flex-grow-1" tabIndex={-1}>
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      {isLocalDatabase && (
        <div className="demo-ribbon no-print" title="VITE_SUPABASE_URL points to the local database">
          <i className="bi bi-database me-1" aria-hidden="true" />
          {t('meta.localDemo')}
        </div>
      )}
    </div>
  );
}
