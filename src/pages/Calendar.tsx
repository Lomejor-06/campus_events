import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import bootstrap5Plugin from '@fullcalendar/bootstrap5';
import type { DatesSetArg, EventInput } from '@fullcalendar/core';
import type { VerboseFormattingArg } from '@fullcalendar/core/internal';
import { categoryColor, categoryLabel, categoryStyle } from '../lib/display';
import { toWallClockString } from '../lib/datetime';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { useQuery } from '../lib/useQuery';
import { listCalendarEvents } from '../services/events';
import { getCategories } from '../services/reference';
import { PageBand, PageBody } from '../components/layout/PageBand';
import { ErrorState } from '../components/ui/States';

const HOUR = 60 * 60 * 1000;

export default function Calendar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [range, setRange] = useState<{ start: number; end: number } | null>(null);
  const [initialView] = useState(() => (window.matchMedia('(max-width: 767.98px)').matches ? 'listMonth' : 'dayGridMonth'));
  useDocumentTitle(t('nav.calendar'));

  const months = t('dates.months', { returnObjects: true });
  const monthsShort = t('dates.monthsShort', { returnObjects: true });
  const weekdays = t('dates.weekdays', { returnObjects: true });
  const weekdaysShort = t('dates.weekdaysShort', { returnObjects: true });

  // The calendar works in "Lagos wall-clock" time (timeZone UTC), so the
  // visible range is shifted back by one hour to get real instants.
  const events = useQuery(range ? `calendar:${range.start}:${range.end}` : null, () =>
    listCalendarEvents(new Date(range!.start - HOUR), new Date(range!.end - HOUR)),
  { keepPrevious: true });
  const categories = useQuery('categories', getCategories);

  const clock = (d: Date) => {
    const h = d.getUTCHours();
    const m = d.getUTCMinutes();
    return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? t('dates.am') : t('dates.pm')}`;
  };
  const dayMonth = (d: { day: number; month: number }) => t('dates.formats.dayMonth', { day: d.day, month: monthsShort[d.month] });
  const monthTitle = (arg: VerboseFormattingArg) => t('dates.formats.monthYear', { month: months[arg.date.month], year: arg.date.year });
  const weekTitle = (arg: VerboseFormattingArg) => {
    const end = arg.end ?? arg.start;
    return `${dayMonth(arg.start)} – ${dayMonth(end)} ${end.year}`;
  };

  const fcEvents: EventInput[] = (events.data ?? []).map((event) => {
    const color = categoryColor(event.category);
    return {
      id: event.id,
      title: event.title,
      start: toWallClockString(event.start_date),
      end: toWallClockString(event.end_date),
      backgroundColor: color,
      borderColor: color,
      textColor: '#ffffff',
      classNames: event.status === 'cancelled' ? ['is-cancelled'] : [],
      extendedProps: { venue: event.venue },
    };
  });

  return (
    <>
      <PageBand title={t('calendar.title')} lead={t('calendar.lead')} crumbs={[{ label: t('nav.calendar') }]} />
      <PageBody>
        <div className="surface p-3 p-md-4 calendar-shell position-relative">
          {events.loading && (
            <div className="position-absolute top-0 end-0 m-3" aria-hidden="true">
              <span className="spinner-border spinner-border-sm text-primary" />
            </div>
          )}
          {events.error ? (
            <ErrorState error={events.error} onRetry={events.reload} />
          ) : (
            <FullCalendar
              plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin, bootstrap5Plugin]}
              themeSystem="bootstrap5"
              initialView={initialView}
              timeZone="UTC"
              now={() => toWallClockString(new Date())}
              firstDay={1}
              height="auto"
              headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,listMonth' }}
              buttonText={{ today: t('calendar.today'), month: t('calendar.month'), week: t('calendar.week'), list: t('calendar.list') }}
              allDayText={t('calendar.allDay')}
              noEventsText={t('calendar.noEvents')}
              moreLinkText={(n) => t('calendar.more', { count: n })}
              // Tooltips and screen-reader labels, so they follow the chosen language too.
              buttonHints={{ prev: t('calendar.previous'), next: t('calendar.next'), today: t('calendar.today') }}
              moreLinkHint={(n: number) => t('calendar.more', { count: n })}
              viewHint={(buttonText: string) => buttonText}
              closeHint={t('common.close')}
              timeHint={t('event.when')}
              eventHint={t('organiser.table.event')}
              dayMaxEvents={3}
              nowIndicator
              slotMinTime="07:00:00"
              slotMaxTime="22:00:00"
              events={fcEvents}
              views={{
                dayGridMonth: { titleFormat: monthTitle },
                listMonth: { titleFormat: monthTitle },
                timeGridWeek: { titleFormat: weekTitle },
              }}
              dayHeaderContent={(arg) =>
                arg.view.type === 'timeGridWeek'
                  ? `${weekdaysShort[arg.date.getUTCDay()]} ${arg.date.getUTCDate()}`
                  : weekdaysShort[arg.date.getUTCDay()]
              }
              listDayFormat={(arg) => `${weekdays[arg.date.marker.getUTCDay()]}, ${dayMonth(arg.date)}`}
              listDaySideFormat={false}
              eventTimeFormat={(arg) => clock(arg.date.marker)}
              slotLabelFormat={(arg) => clock(arg.date.marker)}
              eventClick={(info) => {
                info.jsEvent.preventDefault();
                navigate(`/events/${info.event.id}`);
              }}
              eventDidMount={(info) => {
                const venue = info.event.extendedProps.venue as string | null;
                info.el.setAttribute('title', venue ? `${info.event.title} — ${venue}` : info.event.title);
              }}
              datesSet={(arg: DatesSetArg) => setRange({ start: arg.start.getTime(), end: arg.end.getTime() })}
            />
          )}
        </div>

        <div className="surface p-3 p-md-4 mt-4">
          <div className="small-caps text-secondary mb-3">{t('calendar.legend')}</div>
          <div className="d-flex flex-wrap gap-3">
            {(categories.data ?? []).map((c) => (
              <span key={c.id} className="d-inline-flex align-items-center gap-2 small" style={categoryStyle(c)}>
                <span className="legend-dot" style={{ background: categoryColor(c) }} />
                {categoryLabel(t, c)}
              </span>
            ))}
          </div>
          <p className="small text-secondary mt-3 mb-0">
            <i className="bi bi-clock me-1" aria-hidden="true" />
            {t('dates.timezoneNote')}
          </p>
        </div>
      </PageBody>
    </>
  );
}
