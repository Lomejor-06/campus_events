import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useFormat } from '../../i18n/useFormat';
import { eventState } from '../../lib/display';
import type { CampusEvent } from '../../types';
import { EventActions } from './EventActions';
import { DateBadge, StatePill } from './EventParts';

interface Props {
  events: CampusEvent[];
  onChanged: () => void;
  showOrganiser?: boolean;
}

export function EventTable({ events, onChanged, showOrganiser }: Props) {
  const { t } = useTranslation();
  const f = useFormat();
  return (
    <div className="table-responsive">
      <table className="table data-table align-middle">
        <thead>
          <tr>
            <th scope="col">{t('organiser.table.event')}</th>
            <th scope="col">{t('organiser.table.date')}</th>
            {showOrganiser && <th scope="col">{t('event.organiser')}</th>}
            <th scope="col">{t('organiser.table.status')}</th>
            <th scope="col" className="text-end">{t('organiser.table.registrations')}</th>
            <th scope="col" className="text-end">
              <span className="visually-hidden">{t('common.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => {
            const max = event.max_attendees ?? 0;
            return (
              <tr key={event.id}>
                <td style={{ minWidth: '16rem' }}>
                  <div className="d-flex align-items-center gap-3">
                    <DateBadge value={event.start_date} variant="static sm" />
                    <div className="min-w-0">
                      <Link to={`/events/${event.id}`} className="fw-semibold text-body d-block text-truncate" style={{ maxWidth: '22rem' }}>
                        {event.title}
                      </Link>
                      <div className="small text-secondary text-truncate" style={{ maxWidth: '22rem' }}>
                        {event.venue ?? '—'}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="small text-nowrap">
                  {f.date(event.start_date, 'medium')}
                  <div className="text-secondary">{f.time(event.start_date)}</div>
                </td>
                {showOrganiser && <td className="small">{event.organizer_name ?? '—'}</td>}
                <td>
                  <StatePill state={eventState(event)} />
                </td>
                <td className="text-end text-nowrap">
                  <Link to={`/events/${event.id}/attendees`} className="fw-semibold text-body">
                    {f.number(event.registration_count)}
                  </Link>
                  {max > 0 && <span className="text-secondary"> / {f.number(max)}</span>}
                </td>
                <td className="text-end">
                  <EventActions event={event} onChanged={onChanged} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
