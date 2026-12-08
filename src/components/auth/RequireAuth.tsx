import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { EmptyState, PageLoader } from '../ui/States';

export function AccessDenied() {
  const { t } = useTranslation();
  useDocumentTitle(t('access.title'));
  return (
    <div className="container py-5">
      <div className="surface">
        <EmptyState
          icon="bi-shield-lock"
          title={t('access.title')}
          text={t('access.text')}
          action={
            <Link to="/" className="btn btn-primary">
              {t('common.goHome')}
            </Link>
          }
        />
      </div>
    </div>
  );
}

/** Sends visitors to sign in first, and keeps staff/admin pages for the right people. */
export function RequireAuth({ role, children }: { role?: 'staff' | 'admin'; children: ReactNode }) {
  const { user, loading, isStaff, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if ((role === 'staff' && !isStaff) || (role === 'admin' && !isAdmin)) return <AccessDenied />;
  return <>{children}</>;
}
