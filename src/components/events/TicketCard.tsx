import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { QRCodeSVG } from 'qrcode.react';
import { useFormat } from '../../i18n/useFormat';
import { eventState } from '../../lib/display';
import type { CampusEvent, Registration } from '../../types';
import { StatePill } from './EventParts';

interface Props {
  registration: Registration;
  event: CampusEvent;
  holder: string;
  actions?: ReactNode;
}

/** A printable entry ticket with a QR code that organisers scan at the door. */
export function TicketCard({ registration, event, holder, actions }: Props) {
  const { t } = useTranslation();
  const f = useFormat();
  const state = eventState(event);
  const past = state === 'ended' || state === 'cancelled';
  const code = registration.ticket_code ?? '—';

  return (
    <article className={`ticket${past ? ' is-past' : ''}`}>
      <div className="ticket-main">
        <div className="d-flex align-items-center justify-content-between gap-2">
          <div className="ticket-brand">
            <img src="/images/laspo.jpg" alt="" width={20} height={20} className="rounded-circle" />
            {t('meta.universityShort')} · {t('tickets.admitOne')}
          </div>
          {state !== 'open' && state !== 'full' && state !== 'closed' && <StatePill state={state} />}
        </div>
        <h3 className="h5 mt-2 mb-2 font-display">
          <Link to={`/events/${event.id}`} className="text-reset">
            {event.title}
          </Link>
        </h3>
        <div className="d-grid gap-1">
          <div className="meta-row">
            <i className="bi bi-calendar3" aria-hidden="true" />
            <span>{f.date(event.start_date, 'full')}</span>
          </div>
          <div className="meta-row">
            <i className="bi bi-clock" aria-hidden="true" />
            <span>{f.timeRange(event.start_date, event.end_date)}</span>
          </div>
          {event.venue && (
            <div className="meta-row">
              <i className="bi bi-geo-alt" aria-hidden="true" />
              <span>{event.venue}</span>
            </div>
          )}
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2 mt-3 small">
          <span className="text-secondary">{t('tickets.holder')}:</span>
          <span className="fw-semibold">{holder}</span>
          <span className="text-secondary">·</span>
          {registration.checked_in_at ? (
            <span className="status-pill success">
              <i className="bi bi-check2-circle" aria-hidden="true" />
              {t('tickets.checkedIn', { time: f.dateTime(registration.checked_in_at) })}
            </span>
          ) : (
            <span className="text-secondary">{t('tickets.notCheckedIn')}</span>
          )}
        </div>
        {actions && <div className="d-flex flex-wrap gap-2 mt-3 no-print">{actions}</div>}
      </div>
      <div className="ticket-stub">
        <div className="qr-frame">
          <QRCodeSVG value={code} size={104} fgColor="#062f55" level="M" title={`${t('tickets.code')}: ${code}`} />
        </div>
        <div className="text-center">
          <div className="small-caps text-secondary">{t('tickets.code')}</div>
          <div className="ticket-code">{code}</div>
        </div>
      </div>
    </article>
  );
}
