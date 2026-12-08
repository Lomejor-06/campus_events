import { useTranslation } from 'react-i18next';
import { categoryIcon, categoryLabel, categoryStyle, eventState, spotsLeft, STATE_PILL, type EventState } from '../../lib/display';
import { useFormat } from '../../i18n/useFormat';
import type { CampusEvent } from '../../types';

export function DateBadge({ value, variant }: { value: string; variant?: 'static' | 'static sm' }) {
  const f = useFormat();
  const { month, day } = f.badge(value);
  return (
    <div className={`date-badge${variant ? ` ${variant}` : ''}`} aria-hidden="true">
      <span className="db-month">{month}</span>
      <span className="db-day">{day}</span>
    </div>
  );
}

export function StatePill({ state, className = '' }: { state: EventState; className?: string }) {
  const { t } = useTranslation();
  const icons: Partial<Record<EventState, string>> = {
    live: 'bi-broadcast',
    cancelled: 'bi-x-circle',
    full: 'bi-people-fill',
    closed: 'bi-lock',
    draft: 'bi-pencil',
    ended: 'bi-check2-circle',
  };
  return (
    <span className={`status-pill ${STATE_PILL[state]} ${className}`}>
      {icons[state] && <i className={`bi ${icons[state]}`} aria-hidden="true" />}
      {t(`state.${state}`)}
    </span>
  );
}

export function CategoryPill({ event }: { event: CampusEvent }) {
  const { t } = useTranslation();
  return (
    <span className="cat-pill" style={categoryStyle(event.category)}>
      <i className={`bi ${categoryIcon(event.category)}`} aria-hidden="true" />
      {categoryLabel(t, event.category)}
    </span>
  );
}

interface CoverProps {
  event: CampusEvent;
  tall?: boolean;
  showDate?: boolean;
  showBadges?: boolean;
  className?: string;
}

/** The event picture, or a branded pattern in the category colour when there is none. */
export function EventCover({ event, tall, showDate = true, showBadges = true, className = '' }: CoverProps) {
  const state = eventState(event);
  const showState = state !== 'open';
  return (
    <div className={`event-cover${tall ? ' tall' : ''} ${className}`} style={categoryStyle(event.category)}>
      {event.image_url ? (
        <img className="event-cover-img" src={event.image_url} alt="" loading="lazy" decoding="async" />
      ) : (
        <div className="event-cover-art">
          <span className="cover-ring" />
          <i className={`bi ${categoryIcon(event.category)}`} aria-hidden="true" />
        </div>
      )}
      {showDate && <DateBadge value={event.start_date} />}
      {showBadges && (
        <div className="cover-badges">
          <CategoryPill event={event} />
          {showState && <StatePill state={state} />}
        </div>
      )}
    </div>
  );
}

/** "12 places left" with a progress bar, or the number registered when there is no limit. */
export function CapacityLine({ event, compact }: { event: CampusEvent; compact?: boolean }) {
  const { t } = useTranslation();
  const max = event.max_attendees ?? 0;
  const taken = event.registration_count ?? 0;
  const left = spotsLeft(event);

  if (left === null) {
    return (
      <div className="meta-row">
        <i className="bi bi-people" aria-hidden="true" />
        <span>
          {t('events.card.registered', { count: taken })}
          {!compact && <span className="text-secondary"> · {t('events.card.noLimit')}</span>}
        </span>
      </div>
    );
  }

  const ratio = Math.min(1, taken / max);
  const level = ratio >= 1 ? 'full' : ratio >= 0.8 ? 'warn' : '';
  return (
    <div className="capacity">
      <div className="d-flex justify-content-between small mb-1">
        <span className={`fw-semibold ${left === 0 ? 'text-danger' : left <= 5 ? 'text-warning' : 'text-secondary'}`}>
          {left === 0 ? t('state.full') : t('events.card.spotsLeft', { count: left })}
        </span>
        <span className="text-secondary">
          {taken}/{max}
        </span>
      </div>
      <div
        className="capacity-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={taken}
        aria-label={t('event.capacityOf', { taken, max })}
      >
        <div className={`capacity-fill ${level}`} style={{ width: `${Math.max(3, ratio * 100)}%` }} />
      </div>
    </div>
  );
}
