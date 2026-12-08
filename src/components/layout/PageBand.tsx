import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

interface Crumb {
  label: string;
  to?: string;
}

interface PageBandProps {
  title: ReactNode;
  lead?: ReactNode;
  eyebrow?: ReactNode;
  crumbs?: Crumb[];
  actions?: ReactNode;
  compact?: boolean;
  children?: ReactNode;
}

/** The dark navy band at the top of inner pages. */
export function PageBand({ title, lead, eyebrow, crumbs, actions, compact, children }: PageBandProps) {
  const { t } = useTranslation();
  return (
    <section className={`page-band${compact ? ' compact' : ''}`}>
      <div className="container position-relative">
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">
              <li className="breadcrumb-item">
                <Link to="/">{t('nav.home')}</Link>
              </li>
              {crumbs.map((crumb, i) =>
                crumb.to && i < crumbs.length - 1 ? (
                  <li className="breadcrumb-item" key={i}>
                    <Link to={crumb.to}>{crumb.label}</Link>
                  </li>
                ) : (
                  <li className="breadcrumb-item active text-truncate" aria-current="page" key={i} style={{ maxWidth: '22rem' }}>
                    {crumb.label}
                  </li>
                ),
              )}
            </ol>
          </nav>
        )}
        <div className="d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-3 mt-2">
          <div className="min-w-0">
            {eyebrow && <div className="eyebrow on-dark">{eyebrow}</div>}
            <h1 className="text-balance">{title}</h1>
            {lead && <p className="band-lead">{lead}</p>}
          </div>
          {actions && <div className="d-flex gap-2 flex-wrap flex-shrink-0 no-print">{actions}</div>}
        </div>
        {children}
      </div>
    </section>
  );
}

/** Content area that overlaps the band slightly. */
export function PageBody({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`container page-body pb-5 ${className}`}>{children}</div>;
}
