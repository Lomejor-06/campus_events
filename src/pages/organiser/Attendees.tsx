import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth';
import { useToast } from '../../contexts/toast';
import { useFormat } from '../../i18n/useFormat';
import { downloadCsv } from '../../lib/csv';
import { initials } from '../../lib/display';
import { errorMessage } from '../../lib/errors';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { useQuery } from '../../lib/useQuery';
import { getEvent } from '../../services/events';
import { checkInTicket, listAttendees, removeRegistration, undoCheckIn } from '../../services/registrations';
import { AccessDenied } from '../../components/auth/RequireAuth';
import { PageBand, PageBody } from '../../components/layout/PageBand';
import { Dropdown } from '../../components/ui/Dropdown';
import { ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState, ErrorState, PageLoader, RowsSkeleton } from '../../components/ui/States';
import type { CampusEvent, Registration } from '../../types';

// The browser's built-in QR reader (Chrome on Android, Edge, etc.).
interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<DetectedBarcode[]>;
}
type BarcodeDetectorClass = new (options?: { formats?: string[] }) => BarcodeDetectorLike;

function getDetector(): BarcodeDetectorClass | null {
  return (window as unknown as { BarcodeDetector?: BarcodeDetectorClass }).BarcodeDetector ?? null;
}

function QrScanner({ onCode, onError }: { onCode: (code: string) => void; onError: (reason: 'unsupported' | 'camera') => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const handleCode = useEffectEvent(onCode);
  const handleError = useEffectEvent(onError);

  useEffect(() => {
    const Detector = getDetector();
    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      handleError('unsupported');
      return;
    }
    const detector = new Detector({ formats: ['qr_code'] });
    let stream: MediaStream | null = null;
    let timer = 0;
    let stopped = false;

    const scan = async () => {
      if (stopped || !videoRef.current) return;
      try {
        const found = await detector.detect(videoRef.current);
        const code = found.find((b) => b.rawValue)?.rawValue;
        if (code && !stopped) {
          stopped = true;
          handleCode(code);
          return;
        }
      } catch {
        // The video frame was not ready yet — try again shortly.
      }
      timer = window.setTimeout(() => void scan(), 300);
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then(async (media) => {
        stream = media;
        if (stopped || !videoRef.current) return;
        videoRef.current.srcObject = media;
        await videoRef.current.play();
        void scan();
      })
      .catch(() => handleError('camera'));

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <div className="position-relative rounded-4 overflow-hidden bg-dark mt-3">
      <video ref={videoRef} className="w-100 d-block" muted playsInline style={{ maxHeight: 320, objectFit: 'cover' }} />
      <div
        className="position-absolute top-50 start-50 translate-middle border border-3 border-warning rounded-4"
        style={{ width: 180, height: 180, boxShadow: '0 0 0 2000px rgba(0,0,0,0.35)' }}
        aria-hidden="true"
      />
    </div>
  );
}

export default function AttendeesPage() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const { user, isAdmin } = useAuth();
  const eventQuery = useQuery(`attendees-event:${id}`, () => getEvent(id));
  useDocumentTitle(eventQuery.data ? `${t('attendees.title')} — ${eventQuery.data.title}` : t('attendees.title'));

  if (eventQuery.error) {
    return (
      <div className="container py-5">
        <div className="surface">
          <ErrorState error={eventQuery.error} onRetry={eventQuery.reload} />
        </div>
      </div>
    );
  }
  if (eventQuery.loading) return <PageLoader />;
  const event = eventQuery.data;
  if (!event) {
    return (
      <div className="container py-5">
        <div className="surface">
          <EmptyState icon="bi-calendar2-x" title={t('event.notFound.title')} text={t('event.notFound.text')} />
        </div>
      </div>
    );
  }
  if (event.created_by !== user?.id && !isAdmin) return <AccessDenied />;
  return <AttendeesView event={event} />;
}

function AttendeesView({ event }: { event: CampusEvent }) {
  const { t } = useTranslation();
  const f = useFormat();
  const toast = useToast();
  const query = useQuery(`attendees:${event.id}`, () => listAttendees(event.id));
  const [code, setCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [lastResult, setLastResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [search, setSearch] = useState('');
  const [removing, setRemoving] = useState<Registration | null>(null);
  const [busy, setBusy] = useState(false);
  const canScan = !!getDetector();

  const attendees = query.data ?? [];
  const checkedIn = attendees.filter((a) => a.checked_in_at).length;
  const max = event.max_attendees ?? 0;
  const term = search.trim().toLowerCase();
  const visible = term
    ? attendees.filter((a) =>
        [a.profile?.full_name, a.profile?.email, a.profile?.matric_number, a.profile?.staff_id, a.ticket_code]
          .filter(Boolean)
          .some((v) => v!.toLowerCase().includes(term)),
      )
    : attendees;

  const runCheckIn = async (value: string) => {
    const ticket = value.trim().toUpperCase();
    if (!ticket) return;
    setChecking(true);
    try {
      const result = await checkInTicket(event.id, ticket);
      const name = result.full_name ?? result.ticket_code;
      const text = result.already_checked_in
        ? t('attendees.checkIn.already', { name, time: f.time(result.checked_in_at) })
        : t('attendees.checkIn.success', { name });
      setLastResult({ ok: !result.already_checked_in, text });
      if (result.already_checked_in) toast.info(text);
      else toast.success(text);
      setCode('');
      query.reload();
    } catch (error) {
      const text = errorMessage(error, t);
      setLastResult({ ok: false, text });
      toast.error(text);
    } finally {
      setChecking(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void runCheckIn(code);
  };

  const undo = async (registration: Registration) => {
    try {
      await undoCheckIn(registration.id);
      toast.info(t('attendees.undone'));
      query.reload();
    } catch (error) {
      toast.error(errorMessage(error, t));
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      await removeRegistration(removing.id);
      toast.info(t('attendees.removed'));
      setRemoving(null);
      query.reload();
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => {
    const header = [
      t('attendees.table.name'),
      t('profile.email'),
      t('profile.phone'),
      t('attendees.table.id'),
      t('attendees.table.department'),
      t('attendees.table.ticket'),
      t('attendees.table.registered'),
      t('attendees.table.checkedIn'),
    ];
    const rows = attendees.map((a) => [
      a.profile?.full_name ?? '',
      a.profile?.email ?? '',
      a.profile?.phone ?? '',
      a.profile?.matric_number ?? a.profile?.staff_id ?? '',
      a.profile?.department?.name ?? '',
      a.ticket_code ?? '',
      f.dateTime(a.created_at, 'medium'),
      a.checked_in_at ? f.dateTime(a.checked_in_at, 'medium') : '',
    ]);
    const slug = event.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40);
    downloadCsv(`${t('attendees.csvFile')}-${slug}`, [header, ...rows]);
  };

  const stats = [
    { label: t('attendees.stats.registered'), value: f.number(attendees.length), icon: 'bi-people', tone: '' },
    { label: t('attendees.stats.checkedIn'), value: f.number(checkedIn), icon: 'bi-person-check', tone: 'green' },
    { label: t('attendees.stats.remaining'), value: f.number(attendees.length - checkedIn), icon: 'bi-hourglass-split', tone: 'amber' },
    { label: t('attendees.stats.capacity'), value: max > 0 ? f.number(max) : '∞', icon: 'bi-door-open', tone: 'gold' },
  ];

  return (
    <>
      <PageBand
        title={event.title}
        eyebrow={t('attendees.title')}
        lead={`${f.range(event.start_date, event.end_date, 'full')}${event.venue ? ` · ${event.venue}` : ''}`}
        crumbs={[
          { label: t('organiser.title'), to: '/organiser' },
          { label: event.title, to: `/events/${event.id}` },
          { label: t('attendees.title') },
        ]}
        actions={
          <>
            <button type="button" className="btn btn-ghost-light" onClick={() => window.print()} disabled={!attendees.length}>
              <i className="bi bi-printer me-2" aria-hidden="true" />
              {t('common.print')}
            </button>
            <button type="button" className="btn btn-gold" onClick={exportCsv} disabled={!attendees.length}>
              <i className="bi bi-filetype-csv me-2" aria-hidden="true" />
              {t('common.exportCsv')}
            </button>
          </>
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
                <div className="stat-value">{query.data ? s.value : '—'}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="row g-4">
          <div className="col-lg-4 no-print">
            <div className="surface p-4 sticky-aside">
              <div className="d-flex align-items-center gap-3 mb-2">
                <span className="icon-tile navy">
                  <i className="bi bi-qr-code-scan" aria-hidden="true" />
                </span>
                <h2 className="h5 mb-0">{t('attendees.checkIn.title')}</h2>
              </div>
              <p className="small text-secondary">{t('attendees.checkIn.text')}</p>
              <form onSubmit={submit} className="d-grid gap-2">
                <label className="visually-hidden" htmlFor="checkin-code">
                  {t('tickets.code')}
                </label>
                <input
                  id="checkin-code"
                  className="form-control form-control-lg font-monospace text-uppercase text-center"
                  placeholder={t('attendees.checkIn.placeholder')}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
                <button type="submit" className="btn btn-primary btn-lg" disabled={checking || !code.trim()}>
                  {checking ? <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" /> : <i className="bi bi-check2-circle me-2" aria-hidden="true" />}
                  {t('attendees.checkIn.submit')}
                </button>
                <button
                  type="button"
                  className={`btn ${scanning ? 'btn-outline-danger' : 'btn-soft'}`}
                  onClick={() => setScanning((v) => !v)}
                  disabled={!canScan}
                  title={canScan ? undefined : t('attendees.checkIn.cameraUnsupported')}
                >
                  <i className={`bi ${scanning ? 'bi-camera-video-off' : 'bi-camera'} me-2`} aria-hidden="true" />
                  {scanning ? t('attendees.checkIn.stopScan') : t('attendees.checkIn.scan')}
                </button>
                {!canScan && <div className="form-text">{t('attendees.checkIn.cameraUnsupported')}</div>}
              </form>
              {scanning && (
                <QrScanner
                  onCode={(value) => {
                    setScanning(false);
                    void runCheckIn(value);
                  }}
                  onError={(reason) => {
                    setScanning(false);
                    toast.error(reason === 'camera' ? t('attendees.checkIn.cameraError') : t('attendees.checkIn.cameraUnsupported'));
                  }}
                />
              )}
              {lastResult && (
                <div className={`alert ${lastResult.ok ? 'alert-success' : 'alert-warning'} d-flex gap-2 mt-3 mb-0 small`} role="status">
                  <i className={`bi ${lastResult.ok ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'}`} aria-hidden="true" />
                  <span>{lastResult.text}</span>
                </div>
              )}
            </div>
          </div>

          <div className="col-lg-8">
            <div className="surface overflow-hidden">
              <div className="p-3 border-bottom no-print">
                <div className="input-group">
                  <span className="input-group-text bg-white">
                    <i className="bi bi-search" aria-hidden="true" />
                  </span>
                  <input
                    type="search"
                    className="form-control border-start-0 ps-0"
                    placeholder={t('attendees.searchPlaceholder')}
                    aria-label={t('attendees.searchPlaceholder')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
              {query.error ? (
                <ErrorState error={query.error} onRetry={query.reload} />
              ) : !query.data ? (
                <RowsSkeleton />
              ) : attendees.length === 0 ? (
                <EmptyState
                  icon="bi-people"
                  title={t('attendees.empty.title')}
                  text={t('attendees.empty.text')}
                  action={
                    <Link to={`/events/${event.id}`} className="btn btn-primary">
                      {t('common.view')}
                    </Link>
                  }
                />
              ) : (
                <div className="table-responsive">
                  <table className="table data-table align-middle">
                    <thead>
                      <tr>
                        <th scope="col">{t('attendees.table.name')}</th>
                        <th scope="col">{t('attendees.table.id')}</th>
                        <th scope="col">{t('attendees.table.ticket')}</th>
                        <th scope="col">{t('attendees.table.checkedIn')}</th>
                        <th scope="col" className="no-print">
                          <span className="visually-hidden">{t('common.actions')}</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((a) => (
                        <tr key={a.id}>
                          <td style={{ minWidth: '14rem' }}>
                            <div className="d-flex align-items-center gap-2">
                              <span className="avatar md blue" aria-hidden="true">
                                {initials(a.profile?.full_name)}
                              </span>
                              <div className="min-w-0">
                                <div className="fw-semibold text-truncate">{a.profile?.full_name ?? '—'}</div>
                                <div className="small text-secondary text-truncate">{a.profile?.email}</div>
                                {a.profile?.department && <div className="small text-secondary text-truncate">{a.profile.department.name}</div>}
                              </div>
                            </div>
                          </td>
                          <td className="small text-nowrap">{a.profile?.matric_number ?? a.profile?.staff_id ?? '—'}</td>
                          <td className="font-monospace small fw-semibold text-nowrap">{a.ticket_code}</td>
                          <td className="small text-nowrap">
                            {a.checked_in_at ? (
                              <span className="status-pill success">
                                <i className="bi bi-check2" aria-hidden="true" />
                                {f.time(a.checked_in_at)}
                              </span>
                            ) : (
                              <span className="text-secondary">{t('attendees.notYet')}</span>
                            )}
                          </td>
                          <td className="text-end no-print">
                            <Dropdown
                              floating
                              buttonClassName="btn btn-sm btn-light btn-icon"
                              ariaLabel={`${t('common.actions')}: ${a.profile?.full_name ?? ''}`}
                              label={<i className="bi bi-three-dots" aria-hidden="true" />}
                            >
                              {a.checked_in_at ? (
                                <button type="button" className="dropdown-item" onClick={() => void undo(a)}>
                                  <i className="bi bi-arrow-counterclockwise me-2" aria-hidden="true" />
                                  {t('attendees.undo')}
                                </button>
                              ) : (
                                <button type="button" className="dropdown-item" onClick={() => a.ticket_code && void runCheckIn(a.ticket_code)}>
                                  <i className="bi bi-check2-circle me-2" aria-hidden="true" />
                                  {t('attendees.checkIn.submit')}
                                </button>
                              )}
                              <div className="dropdown-divider" />
                              <button type="button" className="dropdown-item text-danger" onClick={() => setRemoving(a)}>
                                <i className="bi bi-person-x me-2" aria-hidden="true" />
                                {t('attendees.remove')}
                              </button>
                            </Dropdown>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </PageBody>

      <ConfirmDialog
        open={!!removing}
        title={t('attendees.removeConfirm.title')}
        text={t('attendees.removeConfirm.text', { name: removing?.profile?.full_name ?? removing?.ticket_code ?? '' })}
        confirmLabel={t('attendees.remove')}
        danger
        busy={busy}
        onConfirm={() => void confirmRemove()}
        onCancel={() => setRemoving(null)}
      />
    </>
  );
}
