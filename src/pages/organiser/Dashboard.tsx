import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { useFormat } from '../../i18n/useFormat';
import { eventState } from '../../lib/display';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { useQuery } from '../../lib/useQuery';
import { listMyEvents } from '../../services/events';
import { EventTable } from '../../components/events/EventTable';
import { PageBand, PageBody } from '../../components/layout/PageBand';
import { EmptyState, ErrorState, RowsSkeleton } from '../../components/ui/States';
import type { CampusEvent } from '../../types';

type Tab = 'upcoming' | 'drafts' | 'past' | 'cancelled';

function tabOf(event: CampusEvent): Tab {
  const state = eventState(event);
  if (state === 'draft') return 'drafts';
  if (state === 'cancelled') return 'cancelled';
  if (state === 'ended') return 'past';
  return 'upcoming';
}

export default function OrganiserDashboard() {
  const { t } = useTranslation();
  const f = useFormat();
  const { user } = useAuth();
  const userId = user!.id;
  const query = useQuery(`my-events:${userId}`, () => listMyEvents(userId));
  const [tab, setTab] = useState<Tab>('upcoming');
  useDocumentTitle(t('organiser.title'));

  const events = query.data ?? [];
  const groups: Record<Tab, CampusEvent[]> = { upcoming: [], drafts: [], past: [], cancelled: [] };
  for (const event of events) groups[tabOf(event)].push(event);
  groups.upcoming.sort((a, b) => a.start_date.localeCompare(b.start_date));
  groups.drafts.sort((a, b) => a.start_date.localeCompare(b.start_date));

  const registrations = events.reduce((sum, e) => sum + Number(e.registration_count ?? 0), 0);
  const stats = [
    { label: t('organiser.stats.total'), value: events.length, icon: 'bi-calendar-range', tone: '' },
    { label: t('organiser.stats.upcoming'), value: groups.upcoming.length, icon: 'bi-calendar-check', tone: 'green' },
    { label: t('organiser.stats.drafts'), value: groups.drafts.length, icon: 'bi-pencil-square', tone: 'amber' },
    { label: t('organiser.stats.registrations'), value: registrations, icon: 'bi-people', tone: 'gold' },
  ];

  return (
    <>
      <PageBand
        title={t('organiser.title')}
        lead={t('organiser.lead')}
        crumbs={[{ label: t('organiser.title') }]}
        actions={
          <Link to="/events/new" className="btn btn-gold">
            <i className="bi bi-plus-lg me-2" aria-hidden="true" />
            {t('organiser.create')}
          </Link>
        }
      />
      <PageBody>
        <div className="row g-3 mb-4">
          {stats.map((s) => (
            <div className="col-6 col-lg-3" key={s.label}>
              <div className="surface stat-card">
                <span className={`icon-tile ${s.tone}`}>
                  <i className={`bi ${s.icon}`} aria-hidden="true" />
                </span>
                <div className="stat-value">{query.data ? f.number(s.value) : '—'}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="surface overflow-hidden">
          <div className="p-3 border-bottom">
            <div className="segmented overflow-auto mw-100" role="tablist">
              {(['upcoming', 'drafts', 'past', 'cancelled'] as const).map((key) => (
                <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>
                  {t(`organiser.tabs.${key}`)}
                  <span className="count">{groups[key].length}</span>
                </button>
              ))}
            </div>
          </div>
          {query.error ? (
            <ErrorState error={query.error} onRetry={query.reload} />
          ) : !query.data ? (
            <RowsSkeleton />
          ) : groups[tab].length === 0 ? (
            <EmptyState
              icon="bi-calendar-plus"
              title={t('organiser.empty.title')}
              text={t('organiser.empty.text')}
              action={
                <Link to="/events/new" className="btn btn-primary">
                  <i className="bi bi-plus-lg me-2" aria-hidden="true" />
                  {t('organiser.create')}
                </Link>
              }
            />
          ) : (
            <EventTable events={groups[tab]} onChanged={query.reload} />
          )}
        </div>
      </PageBody>
    </>
  );
}
