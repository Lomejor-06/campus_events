import type { CSSProperties } from 'react';
import type { TFunction } from 'i18next';
import en from '../i18n/locales/en';
import type { AppNotification, CampusEvent, Category } from '../types';

// ---------------------------------------------------------------- categories
type CategorySlug = keyof typeof en.categories;
const CATEGORY_SLUGS = Object.keys(en.categories) as CategorySlug[];

export function isCategorySlug(slug: string | null | undefined): slug is CategorySlug {
  return !!slug && (CATEGORY_SLUGS as string[]).includes(slug);
}

/** Category name in the current language (falls back to the name in the database). */
export function categoryLabel(t: TFunction, category: Pick<Category, 'name' | 'slug'> | null | undefined): string {
  if (!category) return t('categories.uncategorised');
  return isCategorySlug(category.slug) ? t(`categories.${category.slug}`) : category.name;
}

export const BRAND_BLUE = '#01499d';
export const BRAND_NAVY = '#062f55';

export function categoryColor(category: Pick<Category, 'color'> | null | undefined): string {
  return category?.color || BRAND_BLUE;
}

export function categoryIcon(category: Pick<Category, 'icon'> | null | undefined): string {
  return category?.icon && /^bi-[a-z0-9-]+$/.test(category.icon) ? category.icon : 'bi-calendar-event';
}

/** CSS variables used by the cover art and category pills. */
export function categoryStyle(category: Pick<Category, 'color'> | null | undefined): CSSProperties {
  const color = categoryColor(category);
  return { '--cat': color, '--cover-a': color, '--cover-b': BRAND_NAVY } as CSSProperties;
}

// ---------------------------------------------------------------- events
export type EventState = 'draft' | 'cancelled' | 'ended' | 'live' | 'full' | 'closed' | 'open';

export function eventState(event: CampusEvent, now: Date = new Date()): EventState {
  if (event.status === 'draft') return 'draft';
  if (event.status === 'cancelled') return 'cancelled';
  const start = new Date(event.start_date).getTime();
  const end = new Date(event.end_date).getTime();
  const t = now.getTime();
  if (event.status === 'completed' || end < t) return 'ended';
  if (start <= t) return 'live';
  const max = event.max_attendees ?? 0;
  if (max > 0 && (event.registration_count ?? 0) >= max) return 'full';
  const deadline = event.registration_deadline ? new Date(event.registration_deadline).getTime() : start;
  if (!event.registration_open || t > deadline) return 'closed';
  return 'open';
}

export const STATE_PILL: Record<EventState, string> = {
  draft: 'neutral',
  cancelled: 'solid-danger',
  ended: 'dark',
  live: 'success',
  full: 'warning',
  closed: 'warning',
  open: 'info',
};

export function spotsLeft(event: CampusEvent): number | null {
  const max = event.max_attendees ?? 0;
  if (max <= 0) return null;
  return Math.max(0, max - (event.registration_count ?? 0));
}

// ---------------------------------------------------------------- people
/** Titles written before a name, e.g. "Dr.", "Engr." or "Prof. Dr.". */
const TITLES = /^((dr|prof|mr|mrs|ms|miss|engr|arc|barr|rev|pastor|chief|alhaji|alhaja)\.?\s+)+/i;

function withoutTitles(name: string | null | undefined): string {
  return (name ?? '').trim().replace(TITLES, '');
}

/** First name for greetings: "Dr. Funmilayo Adesina" → "Funmilayo". For an email, the part before the @. */
export function firstName(name: string | null | undefined): string {
  return withoutTitles(name).split(/[\s@]/)[0] ?? '';
}

export function initials(name: string | null | undefined, fallback = '?'): string {
  const parts = withoutTitles(name).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

// ---------------------------------------------------------------- notifications
const NOTIFICATION_ICONS: Record<string, { icon: string; tone: string }> = {
  event_published: { icon: 'bi-megaphone', tone: '' },
  event_cancelled: { icon: 'bi-x-octagon', tone: 'red' },
  event_updated: { icon: 'bi-arrow-repeat', tone: 'amber' },
  registration_confirmed: { icon: 'bi-ticket-perforated', tone: 'green' },
  lecturer_pending: { icon: 'bi-person-badge', tone: 'gold' },
  lecturer_approved: { icon: 'bi-patch-check', tone: 'green' },
  announcement: { icon: 'bi-broadcast', tone: 'navy' },
};

export function notificationIcon(type: string) {
  return NOTIFICATION_ICONS[type] ?? { icon: 'bi-bell', tone: '' };
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** Builds the title and message in the reader's language from the notification type and data. */
export function notificationText(t: TFunction, n: Pick<AppNotification, 'type' | 'data' | 'title' | 'message'>) {
  const data = n.data ?? {};
  const event = text(data.event_title);
  switch (n.type) {
    case 'event_published':
      return {
        title: t('notifications.types.event_published.title', { event }),
        message: t('notifications.types.event_published.message', { event, organiser: text(data.organizer) || t('notifications.someone') }),
      };
    case 'event_cancelled':
      return {
        title: t('notifications.types.event_cancelled.title', { event }),
        message: t('notifications.types.event_cancelled.message', { event }),
      };
    case 'event_updated':
      return {
        title: t('notifications.types.event_updated.title', { event }),
        message: t('notifications.types.event_updated.message', { event }),
      };
    case 'registration_confirmed':
      return {
        title: t('notifications.types.registration_confirmed.title'),
        message: t('notifications.types.registration_confirmed.message', { event, code: text(data.ticket_code) }),
      };
    case 'lecturer_pending':
      return {
        title: t('notifications.types.lecturer_pending.title'),
        message: t('notifications.types.lecturer_pending.message', { name: text(data.name), email: text(data.email) }),
      };
    case 'lecturer_approved':
      return {
        title: t('notifications.types.lecturer_approved.title'),
        message: t('notifications.types.lecturer_approved.message'),
      };
    default:
      return { title: n.title, message: n.message };
  }
}
