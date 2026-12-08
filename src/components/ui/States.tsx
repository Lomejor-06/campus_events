import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '../../lib/errors';

export function PageLoader({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <img src="/images/laspo.jpg" alt="" className="loader-crest" />
      <span className="small fw-semibold">{label ?? t('common.loading')}</span>
    </div>
  );
}

interface EmptyProps {
  icon?: string;
  title: string;
  text?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon = 'bi-calendar2-x', title, text, action, className = '' }: EmptyProps) {
  return (
    <div className={`empty-state ${className}`}>
      <div className="empty-icon">
        <i className={`bi ${icon}`} aria-hidden="true" />
      </div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon="bi-wifi-off"
      title={t('errors.loadFailed')}
      text={errorMessage(error, t)}
      action={
        onRetry && (
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            <i className="bi bi-arrow-clockwise me-2" aria-hidden="true" />
            {t('common.retry')}
          </button>
        )
      }
    />
  );
}

export function CardGridSkeleton({ count = 6, columns = 'col-md-6 col-xl-4' }: { count?: number; columns?: string }) {
  return (
    <div className="row g-4" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div className={columns} key={i}>
          <div className="surface overflow-hidden h-100">
            <div className="skeleton rounded-0" style={{ aspectRatio: '16 / 9' }} />
            <div className="p-4">
              <div className="skeleton mb-3" style={{ height: 18, width: '85%' }} />
              <div className="skeleton mb-2" style={{ height: 12, width: '60%' }} />
              <div className="skeleton mb-4" style={{ height: 12, width: '50%' }} />
              <div className="skeleton" style={{ height: 6, width: '100%' }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function RowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="p-3" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div className="d-flex align-items-center gap-3 py-3" key={i}>
          <div className="skeleton rounded-circle flex-shrink-0" style={{ width: 40, height: 40 }} />
          <div className="flex-grow-1">
            <div className="skeleton mb-2" style={{ height: 14, width: `${70 - (i % 3) * 12}%` }} />
            <div className="skeleton" style={{ height: 10, width: '35%' }} />
          </div>
        </div>
      ))}
    </div>
  );
}
