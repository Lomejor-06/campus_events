import type { CampusEvent } from '../types';
import { toUtcStamp } from './datetime';

type CalendarEvent = Pick<CampusEvent, 'id' | 'title' | 'description' | 'start_date' | 'end_date' | 'venue'>;

const escapeText = (value: string) =>
  value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

// Lines longer than 75 bytes must be folded (RFC 5545).
function fold(line: string): string {
  const out: string[] = [];
  let current = '';
  for (const char of line) {
    if (new TextEncoder().encode(current + char).length > 74) {
      out.push(current);
      current = ' ' + char;
    } else {
      current += char;
    }
  }
  out.push(current);
  return out.join('\r\n');
}

export function eventUrl(id: string): string {
  return `${window.location.origin}/events/${id}`;
}

export function buildIcs(event: CalendarEvent): string {
  const url = eventUrl(event.id);
  const description = [event.description ?? '', url].filter(Boolean).join('\n\n');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LASUSTECH//Campus Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@campus-events.lasustech`,
    `DTSTAMP:${toUtcStamp(new Date())}`,
    `DTSTART:${toUtcStamp(event.start_date)}`,
    `DTEND:${toUtcStamp(event.end_date)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(description)}`,
    event.venue ? `LOCATION:${escapeText(`${event.venue}, LASUSTECH, Ikorodu`)}` : '',
    `URL:${url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function downloadIcs(event: CalendarEvent) {
  const blob = new Blob([buildIcs(event)], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${event.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'event'}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function googleCalendarUrl(event: CalendarEvent): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${toUtcStamp(event.start_date)}/${toUtcStamp(event.end_date)}`,
    details: `${event.description ? event.description.slice(0, 600) + '\n\n' : ''}${eventUrl(event.id)}`,
    location: event.venue ? `${event.venue}, LASUSTECH, Ikorodu` : 'LASUSTECH, Ikorodu',
    ctz: 'Africa/Lagos',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
