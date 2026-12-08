import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useFormat } from '../../i18n/useFormat';
import type { CampusEvent } from '../../types';
import { CapacityLine, EventCover } from './EventParts';

interface Props {
  event: CampusEvent;
  /** Extra buttons shown under the card (e.g. "Remove from saved"). */
  footer?: ReactNode;
}

export function EventCard({ event, footer }: Props) {
  const { t } = useTranslation();
  const f = useFormat();
  return (
    <article className="surface surface-hover event-card">
      <EventCover event={event} />
      <div className="p-3 p-xl-4 d-flex flex-column flex-grow-1">
        <h3 className="event-title line-clamp-2">
          <Link to={`/events/${event.id}`} className="stretched-link text-reset text-decoration-none">
            {event.title}
          </Link>
        </h3>
        <div className="d-grid gap-1 mb-3">
          <div className="meta-row">
            <i className="bi bi-clock" aria-hidden="true" />
            <span className="text-truncate">{f.range(event.start_date, event.end_date)}</span>
          </div>
          {event.venue && (
            <div className="meta-row">
              <i className="bi bi-geo-alt" aria-hidden="true" />
              <span className="text-truncate">{event.venue}</span>
            </div>
          )}
          {event.organizer_name && (
            <div className="meta-row">
              <i className="bi bi-person-badge" aria-hidden="true" />
              <span className="text-truncate">{t('events.card.by', { name: event.organizer_name })}</span>
            </div>
          )}
        </div>
        <div className="mt-auto">
          <CapacityLine event={event} compact />
        </div>
        {footer && (
          <div className="mt-3 pt-3 border-top position-relative" style={{ zIndex: 2 }}>
            {footer}
          </div>
        )}
      </div>
    </article>
  );
}
