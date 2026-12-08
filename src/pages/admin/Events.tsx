import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { useQuery } from '../../lib/useQuery';
import { listAllEvents } from '../../services/events';
import { EventTable } from '../../components/events/EventTable';
import { EmptyState, ErrorState, RowsSkeleton } from '../../components/ui/States';
import type { EventStatus } from '../../types';
import { AdminHeading } from './AdminShell';

const STATUSES: EventStatus[] = ['published', 'draft', 'cancelled', 'completed'];

export default function AdminEvents() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const status = (STATUSES as string[]).includes(params.get('status') ?? '') ? (params.get('status') as EventStatus) : 'all';
  const search = params.get('q') ?? '';
  const [draft, setDraft] = useState(search);
  const query = useQuery(`admin-events:${status}:${search}`, () => listAllEvents({ status, search }), { keepPrevious: true });
  useDocumentTitle(t('admin.nav.events'));

  const setFilter = (name: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setFilter('q', draft.trim() || null);
  };

  return (
    <>
      <AdminHeading
        title={t('admin.nav.events')}
        lead={t('admin.events.lead')}
        actions={
          <Link to="/events/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-2" aria-hidden="true" />
            {t('nav.createEvent')}
          </Link>
        }
      />
      <div className="surface overflow-hidden">
        <div className="p-3 border-bottom">
          <form className="row g-2" role="search" onSubmit={submit}>
            <div className="col-md-7">
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <i className="bi bi-search" aria-hidden="true" />
                </span>
                <input
                  type="search"
                  className="form-control border-start-0 ps-0"
                  placeholder={t('admin.events.search')}
                  aria-label={t('admin.events.search')}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (!e.target.value && search) setFilter('q', null);
                  }}
                />
              </div>
            </div>
            <div className="col-8 col-md-3">
              <select className="form-select" value={status} aria-label={t('organiser.table.status')} onChange={(e) => setFilter('status', e.target.value === 'all' ? null : e.target.value)}>
                <option value="all">{t('admin.events.allStatuses')}</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(`state.${s}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-4 col-md-2 d-grid">
              <button type="submit" className="btn btn-primary">
                {t('common.search')}
              </button>
            </div>
          </form>
        </div>
        {query.error ? (
          <ErrorState error={query.error} onRetry={query.reload} />
        ) : !query.data ? (
          <RowsSkeleton />
        ) : query.data.length === 0 ? (
          <EmptyState icon="bi-calendar2-x" title={t('admin.events.empty')} />
        ) : (
          <div style={{ opacity: query.loading ? 0.6 : 1 }}>
            <EventTable events={query.data} onChanged={query.reload} showOrganiser />
          </div>
        )}
      </div>
    </>
  );
}
