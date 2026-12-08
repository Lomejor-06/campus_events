import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../contexts/auth';
import { useToast } from '../contexts/toast';
import { useFormat } from '../i18n/useFormat';
import { eventState, spotsLeft } from '../lib/display';
import { errorMessage } from '../lib/errors';
import { downloadIcs, eventUrl, googleCalendarUrl } from '../lib/ics';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { useQuery } from '../lib/useQuery';
import { getEvent } from '../services/events';
import { cancelRegistration, getMyRegistration, registerForEvent } from '../services/registrations';
import { isEventSaved, saveEvent, unsaveEvent } from '../services/saved';
import { CapacityLine, CategoryPill, EventCover, StatePill } from '../components/events/EventParts';
import { PageBody } from '../components/layout/PageBand';
import { ConfirmDialog } from '../components/ui/Modal';
import { EmptyState, ErrorState, PageLoader } from '../components/ui/States';
import type { CampusEvent, Registration } from '../types';

function Fact({ icon, label, children }: { icon: string; label: string; children: ReactNode }) {
  return (
    <div className="fact">
      <span className="icon-tile">
        <i className={`bi ${icon}`} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <div className="fact-label">{label}</div>
        <div className="fact-value">{children}</div>
      </div>
    </div>
  );
}

export default function EventDetail() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const f = useFormat();
  const toast = useToast();
  const { user, profile, isAdmin } = useAuth();
  const userId = user?.id ?? null;

  const eventQuery = useQuery(`event:${id}`, () => getEvent(id));
  const mine = useQuery(userId ? `event-mine:${id}:${userId}` : null, async () => {
    const [registration, saved] = await Promise.all([getMyRegistration(id, userId!), isEventSaved(id, userId!)]);
    return { registration, saved };
  });

  const [busy, setBusy] = useState<'register' | 'cancel' | 'save' | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const event = eventQuery.data;
  useDocumentTitle(event?.title ?? (eventQuery.loading ? null : t('event.notFound.title')));

  if (eventQuery.error) {
    return (
      <div className="container py-5">
        <div className="surface">
          <ErrorState error={eventQuery.error} onRetry={eventQuery.reload} />
        </div>
      </div>
    );
  }
  if (eventQuery.loading && !event) return <PageLoader />;
  if (!event) {
    return (
      <div className="container py-5">
        <div className="surface">
          <EmptyState
            icon="bi-calendar2-x"
            title={t('event.notFound.title')}
            text={t('event.notFound.text')}
            action={
              <Link to="/events" className="btn btn-primary">
                {t('common.browseEvents')}
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const state = eventState(event);
  const registration = mine.data?.registration ?? null;
  const saved = mine.data?.saved ?? false;
  const isOwner = !!userId && event.created_by === userId;
  const canManage = isOwner || isAdmin;
  const max = event.max_attendees ?? 0;
  const taken = event.registration_count ?? 0;
  const departmentName = event.department?.name ?? '';
  const startsIn = state === 'open' || state === 'full' || state === 'closed' ? f.countdown(event.start_date) : null;

  const reloadAll = () => {
    eventQuery.reload();
    mine.reload();
  };

  const register = async () => {
    if (!userId) return;
    setBusy('register');
    try {
      await registerForEvent(event.id, userId);
      toast.success(t('event.registeredToast'));
      reloadAll();
    } catch (error) {
      toast.error(errorMessage(error, t));
      eventQuery.reload();
    } finally {
      setBusy(null);
    }
  };

  const cancel = async () => {
    if (!userId) return;
    setBusy('cancel');
    try {
      await cancelRegistration(event.id, userId);
      toast.info(t('event.cancelledToast'));
      setConfirmCancel(false);
      reloadAll();
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(null);
    }
  };

  const toggleSave = async () => {
    if (!userId) return;
    setBusy('save');
    try {
      if (saved) await unsaveEvent(event.id, userId);
      else await saveEvent(event.id, userId);
      mine.mutate((d) => (d ? { ...d, saved: !saved } : d));
      toast.success(saved ? t('event.unsavedToast') : t('event.savedToast'));
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(null);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(eventUrl(event.id));
      toast.success(t('event.linkCopied'));
    } catch {
      window.prompt(t('event.copyLink'), eventUrl(event.id));
    }
  };

  return (
    <>
      <section className="page-band compact">
        <div className="container position-relative">
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">
              <li className="breadcrumb-item">
                <Link to="/">{t('nav.home')}</Link>
              </li>
              <li className="breadcrumb-item">
                <Link to="/events">{t('event.breadcrumb')}</Link>
              </li>
              <li className="breadcrumb-item active text-truncate" aria-current="page" style={{ maxWidth: '20rem' }}>
                {event.title}
              </li>
            </ol>
          </nav>
          <div className="d-flex flex-wrap gap-2 mt-3">
            <CategoryPill event={event} />
            {state !== 'open' && <StatePill state={state} />}
            {event.audience === 'department' && (
              <span className="status-pill gold">
                <i className="bi bi-mortarboard" aria-hidden="true" />
                {t('state.departmentOnly')}
              </span>
            )}
            {startsIn && (
              <span className="status-pill dark">
                <i className="bi bi-hourglass-split" aria-hidden="true" />
                {startsIn}
              </span>
            )}
          </div>
          <h1 className="text-balance mt-2" style={{ maxWidth: '52rem' }}>
            {event.title}
          </h1>
          <div className="d-flex flex-wrap gap-3 text-white-50 small">
            <span>
              <i className="bi bi-calendar3 me-2 text-gold" aria-hidden="true" />
              {f.range(event.start_date, event.end_date, 'full')}
            </span>
            {event.venue && (
              <span>
                <i className="bi bi-geo-alt me-2 text-gold" aria-hidden="true" />
                {event.venue}
              </span>
            )}
          </div>
        </div>
      </section>

      <PageBody>
        <div className="row g-4">
          <div className="col-lg-8">
            {event.status === 'draft' && (
              <div className="alert alert-secondary d-flex gap-2">
                <i className="bi bi-pencil-square" aria-hidden="true" />
                {t('event.draftBanner')}
              </div>
            )}
            {event.status === 'cancelled' && (
              <div className="alert alert-danger d-flex gap-2">
                <i className="bi bi-x-octagon" aria-hidden="true" />
                {t('event.cancelledBanner')}
              </div>
            )}

            <div className="surface overflow-hidden mb-4">
              <EventCover event={event} tall showDate={false} showBadges={false} />
            </div>

            <div className="surface p-4 p-md-5 mb-4">
              <h2 className="h4 mb-3">{t('event.about')}</h2>
              {event.description ? (
                <div className="prose">{event.description}</div>
              ) : (
                <p className="text-secondary mb-0">{t('event.noDescription')}</p>
              )}
            </div>

            <div className="surface p-4 p-md-5">
              <h2 className="h4 mb-4">{t('common.details')}</h2>
              <div className="fact-list">
                <Fact icon="bi-calendar3" label={t('event.when')}>
                  {f.date(event.start_date, 'full')}
                  <div className="fw-normal text-secondary">
                    {f.timeRange(event.start_date, event.end_date)} · {t('dates.timezoneNote')}
                  </div>
                </Fact>
                <Fact icon="bi-geo-alt" label={t('event.where')}>
                  {event.venue || t('common.unknown')}
                  {event.venue_info?.location && <div className="fw-normal text-secondary">{event.venue_info.location}</div>}
                </Fact>
                <Fact icon="bi-person-badge" label={t('event.organiser')}>
                  {event.organizer_name || t('common.unknown')}
                </Fact>
                <Fact icon="bi-buildings" label={t('event.department')}>
                  {departmentName || t('event.universityWide')}
                </Fact>
                <Fact icon="bi-people" label={t('event.audience')}>
                  {event.audience === 'department' && departmentName
                    ? t('event.audienceDepartment', { department: departmentName })
                    : t('event.audienceEveryone')}
                </Fact>
                <Fact icon="bi-person-check" label={t('event.capacity')}>
                  {max > 0 ? t('event.capacityOf', { taken, max }) : t('event.capacityUnlimited', { taken })}
                </Fact>
                <Fact icon="bi-hourglass-bottom" label={t('event.deadline')}>
                  {f.dateTime(event.registration_deadline ?? event.start_date, 'medium')}
                </Fact>
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="sticky-aside d-grid gap-4">
              <RegistrationPanel
                event={event}
                registration={registration}
                loadingMine={!!userId && mine.loading && !mine.data}
                signedIn={!!userId}
                profileDepartmentId={profile?.department_id ?? null}
                profileRole={profile?.role ?? null}
                busy={busy}
                onRegister={() => void register()}
                onCancel={() => setConfirmCancel(true)}
                holder={profile?.full_name || user?.email || ''}
              />

              <div className="surface p-4">
                <div className="d-grid gap-2">
                  {userId && (
                    <button
                      type="button"
                      className={`btn ${saved ? 'btn-navy' : 'btn-outline-secondary'}`}
                      onClick={() => void toggleSave()}
                      disabled={busy === 'save' || !mine.data}
                      aria-pressed={saved}
                    >
                      <i className={`bi ${saved ? 'bi-bookmark-check-fill' : 'bi-bookmark'} me-2`} aria-hidden="true" />
                      {saved ? t('event.saved') : t('event.save')}
                    </button>
                  )}
                  <div className="small-caps text-secondary mt-2">{t('event.addToCalendar')}</div>
                  <a className="btn btn-soft" href={googleCalendarUrl(event)} target="_blank" rel="noreferrer">
                    <i className="bi bi-google me-2" aria-hidden="true" />
                    {t('event.googleCalendar')}
                  </a>
                  <button type="button" className="btn btn-soft" onClick={() => downloadIcs(event)}>
                    <i className="bi bi-calendar-plus me-2" aria-hidden="true" />
                    {t('event.downloadIcs')}
                  </button>
                  <div className="small-caps text-secondary mt-2">{t('common.share')}</div>
                  <div className="d-flex gap-2">
                    <a
                      className="btn btn-soft flex-fill"
                      href={`https://wa.me/?text=${encodeURIComponent(`${event.title} — ${eventUrl(event.id)}`)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <i className="bi bi-whatsapp me-2" aria-hidden="true" />
                      {t('event.shareWhatsApp')}
                    </a>
                    <button type="button" className="btn btn-soft btn-icon flex-shrink-0" onClick={() => void copyLink()} aria-label={t('event.copyLink')} title={t('event.copyLink')}>
                      <i className="bi bi-link-45deg fs-5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {canManage && (
                <div className="surface p-4">
                  <div className="small-caps text-gold-dark mb-3">{t('event.organiserTools')}</div>
                  <div className="d-grid gap-2">
                    <Link to={`/events/${event.id}/edit`} className="btn btn-outline-primary">
                      <i className="bi bi-pencil me-2" aria-hidden="true" />
                      {t('event.edit')}
                    </Link>
                    <Link to={`/events/${event.id}/attendees`} className="btn btn-primary">
                      <i className="bi bi-person-check me-2" aria-hidden="true" />
                      {t('event.attendees')}
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </PageBody>

      <ConfirmDialog
        open={confirmCancel}
        title={t('event.cancelConfirmTitle')}
        text={t('event.cancelConfirmText')}
        confirmLabel={t('event.cancelRegistration')}
        danger
        busy={busy === 'cancel'}
        onConfirm={() => void cancel()}
        onCancel={() => setConfirmCancel(false)}
      />
    </>
  );
}

interface PanelProps {
  event: CampusEvent;
  registration: Registration | null;
  loadingMine: boolean;
  signedIn: boolean;
  profileDepartmentId: number | null;
  profileRole: string | null;
  busy: string | null;
  holder: string;
  onRegister: () => void;
  onCancel: () => void;
}

function RegistrationPanel({ event, registration, loadingMine, signedIn, profileDepartmentId, profileRole, busy, holder, onRegister, onCancel }: PanelProps) {
  const { t } = useTranslation();
  const f = useFormat();
  const state = eventState(event);
  const left = spotsLeft(event);

  if (registration) {
    const canCancel = state === 'open' || state === 'full' || state === 'closed';
    return (
      <div className="surface overflow-hidden">
        <div className="p-4 text-white" style={{ background: 'linear-gradient(135deg, var(--lasu-navy), var(--lasu-blue))' }}>
          <div className="d-flex align-items-center gap-2 small-caps text-gold mb-2">
            <i className="bi bi-patch-check-fill" aria-hidden="true" />
            {t('event.yourTicket')}
          </div>
          <div className="font-display fs-3 lh-sm">{t('event.registeredTitle')}</div>
          <div className="text-white-50 small mt-1">{t('event.registeredText')}</div>
        </div>
        <div className="p-4 text-center">
          <div className="qr-frame d-inline-block mb-3">
            <QRCodeSVG value={registration.ticket_code ?? ''} size={148} fgColor="#062f55" level="M" />
          </div>
          <div className="small-caps text-secondary">{t('tickets.code')}</div>
          <div className="ticket-code fs-5 fw-bold font-monospace text-navy">{registration.ticket_code}</div>
          <div className="small text-secondary mt-1">{holder}</div>
          {registration.checked_in_at && (
            <div className="status-pill success mt-3">
              <i className="bi bi-check2-circle" aria-hidden="true" />
              {t('tickets.checkedIn', { time: f.dateTime(registration.checked_in_at) })}
            </div>
          )}
          <div className="d-grid gap-2 mt-4">
            <Link to="/tickets" className="btn btn-soft">
              <i className="bi bi-ticket-perforated me-2" aria-hidden="true" />
              {t('event.viewTickets')}
            </Link>
            {canCancel && (
              <button type="button" className="btn btn-link text-danger text-decoration-none" onClick={onCancel} disabled={busy === 'cancel'}>
                {t('event.cancelRegistration')}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  let reason: string | null = null;
  if (state === 'draft') reason = t('event.closedReason.draft');
  else if (state === 'cancelled') reason = t('event.closedReason.cancelled');
  else if (state === 'ended') reason = t('event.closedReason.ended');
  else if (state === 'live') reason = t('event.closedReason.live');
  else if (state === 'full') reason = t('event.closedReason.full');
  else if (state === 'closed') reason = t('event.closedReason.closed');
  else if (
    signedIn &&
    event.audience === 'department' &&
    profileRole === 'student' &&
    event.department_id !== null &&
    profileDepartmentId !== event.department_id
  ) {
    reason = t('event.closedReason.department', { department: event.department?.name ?? '' });
  }

  return (
    <div className="surface p-4">
      <div className="d-flex align-items-baseline justify-content-between mb-3">
        <div className="font-display fs-4 text-navy">
          {state === 'open' ? (left === null ? t('state.open') : t('events.card.spotsLeft', { count: left })) : t(`state.${state}`)}
        </div>
      </div>
      <div className="mb-4">
        <CapacityLine event={event} />
      </div>

      {reason ? (
        <div className="alert alert-light border d-flex gap-2 mb-0 small">
          <i className="bi bi-info-circle text-primary" aria-hidden="true" />
          <span>{reason}</span>
        </div>
      ) : !signedIn ? (
        <>
          <div className="fw-bold mb-1">{t('event.signInTitle')}</div>
          <p className="small text-secondary">{t('event.signInText')}</p>
          <Link to={`/login?next=${encodeURIComponent(`/events/${event.id}`)}`} className="btn btn-primary btn-lg w-100">
            <i className="bi bi-box-arrow-in-right me-2" aria-hidden="true" />
            {t('event.signInToRegister')}
          </Link>
        </>
      ) : (
        <>
          <button type="button" className="btn btn-gold btn-lg w-100" onClick={onRegister} disabled={busy === 'register' || loadingMine}>
            {busy === 'register' ? (
              <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
            ) : (
              <i className="bi bi-ticket-perforated me-2" aria-hidden="true" />
            )}
            {busy === 'register' ? t('event.registering') : t('event.register')}
          </button>
          <div className="small text-secondary text-center mt-2">
            {t('event.deadline')}: {f.dateTime(event.registration_deadline ?? event.start_date)}
          </div>
        </>
      )}
    </div>
  );
}
