import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { useToast } from '../../contexts/toast';
import { eventState } from '../../lib/display';
import { errorMessage } from '../../lib/errors';
import { downloadIcs } from '../../lib/ics';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { useQuery } from '../../lib/useQuery';
import { cancelRegistration, listMyRegistrations } from '../../services/registrations';
import { TicketCard } from '../../components/events/TicketCard';
import { PageBand, PageBody } from '../../components/layout/PageBand';
import { ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState, ErrorState, RowsSkeleton } from '../../components/ui/States';
import type { Registration } from '../../types';

export default function Tickets() {
  const { t } = useTranslation();
  const toast = useToast();
  const { user, profile } = useAuth();
  const userId = user!.id;
  const query = useQuery(`tickets:${userId}`, () => listMyRegistrations(userId));
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [cancelling, setCancelling] = useState<Registration | null>(null);
  const [busy, setBusy] = useState(false);
  useDocumentTitle(t('tickets.title'));

  const all = query.data ?? [];
  const upcoming = all
    .filter((r) => !['ended', 'cancelled'].includes(eventState(r.event!)))
    .sort((a, b) => a.event!.start_date.localeCompare(b.event!.start_date));
  const past = all
    .filter((r) => ['ended', 'cancelled'].includes(eventState(r.event!)))
    .sort((a, b) => b.event!.start_date.localeCompare(a.event!.start_date));
  const list = tab === 'upcoming' ? upcoming : past;
  const holder = profile?.full_name || user?.email || '';

  const confirmCancel = async () => {
    if (!cancelling) return;
    setBusy(true);
    try {
      await cancelRegistration(cancelling.event_id, userId);
      toast.info(t('event.cancelledToast'));
      setCancelling(null);
      query.reload();
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageBand
        title={t('tickets.title')}
        lead={t('tickets.lead')}
        crumbs={[{ label: t('tickets.title') }]}
        actions={
          list.length > 0 && (
            <button type="button" className="btn btn-ghost-light" onClick={() => window.print()}>
              <i className="bi bi-printer me-2" aria-hidden="true" />
              {t('common.print')}
            </button>
          )
        }
      />
      <PageBody>
        <div className="segmented mb-4 no-print" role="tablist">
          {(['upcoming', 'past'] as const).map((key) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>
              {t(`tickets.${key}`)}
              <span className="count">{key === 'upcoming' ? upcoming.length : past.length}</span>
            </button>
          ))}
        </div>

        {query.error ? (
          <div className="surface">
            <ErrorState error={query.error} onRetry={query.reload} />
          </div>
        ) : !query.data ? (
          <div className="surface">
            <RowsSkeleton rows={3} />
          </div>
        ) : list.length === 0 ? (
          <div className="surface">
            <EmptyState
              icon="bi-ticket-perforated"
              title={tab === 'upcoming' ? t('tickets.empty.title') : t('tickets.emptyPast.title')}
              text={tab === 'upcoming' ? t('tickets.empty.text') : t('tickets.emptyPast.text')}
              action={
                tab === 'upcoming' && (
                  <Link to="/events" className="btn btn-primary">
                    {t('common.browseEvents')}
                  </Link>
                )
              }
            />
          </div>
        ) : (
          <div className="d-grid gap-4">
            {list.map((registration) => {
              const event = registration.event!;
              const state = eventState(event);
              const canCancel = state === 'open' || state === 'full' || state === 'closed';
              return (
                <TicketCard
                  key={registration.id}
                  registration={registration}
                  event={event}
                  holder={holder}
                  actions={
                    <>
                      <Link to={`/events/${event.id}`} className="btn btn-sm btn-soft">
                        <i className="bi bi-box-arrow-up-right me-1" aria-hidden="true" />
                        {t('common.view')}
                      </Link>
                      {state !== 'cancelled' && state !== 'ended' && (
                        <button type="button" className="btn btn-sm btn-soft" onClick={() => downloadIcs(event)}>
                          <i className="bi bi-calendar-plus me-1" aria-hidden="true" />
                          {t('event.addToCalendar')}
                        </button>
                      )}
                      {canCancel && (
                        <button type="button" className="btn btn-sm btn-link text-danger text-decoration-none" onClick={() => setCancelling(registration)}>
                          {t('tickets.cancel')}
                        </button>
                      )}
                    </>
                  }
                />
              );
            })}
            <p className="small text-secondary text-center mb-0 no-print">
              <i className="bi bi-qr-code me-1" aria-hidden="true" />
              {t('tickets.showAtEntrance')}
            </p>
          </div>
        )}
      </PageBody>

      <ConfirmDialog
        open={!!cancelling}
        title={t('event.cancelConfirmTitle')}
        text={
          <>
            <strong className="d-block text-body mb-2">{cancelling?.event?.title}</strong>
            {t('event.cancelConfirmText')}
          </>
        }
        confirmLabel={t('event.cancelRegistration')}
        danger
        busy={busy}
        onConfirm={() => void confirmCancel()}
        onCancel={() => setCancelling(null)}
      />
    </>
  );
}
