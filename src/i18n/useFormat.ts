import { useTranslation } from 'react-i18next';
import { dayDifference, isSameLagosDay, toLagos } from '../lib/datetime';

type DateStyle = 'full' | 'medium' | 'short' | 'dayMonth' | 'monthYear';
type DateInput = Date | string | number;

const numberFormat = new Intl.NumberFormat('en-NG');

/**
 * Date, time and number formatting in the current language, always in Lagos
 * time. Month and day names come from the translation files, so they read
 * correctly in Yorùbá, Igbo, Hausa and Pidgin on every browser.
 */
export function useFormat() {
  const { t } = useTranslation();
  const months = t('dates.months', { returnObjects: true });
  const monthsShort = t('dates.monthsShort', { returnObjects: true });
  const weekdays = t('dates.weekdays', { returnObjects: true });
  const weekdaysShort = t('dates.weekdaysShort', { returnObjects: true });

  const parts = (value: DateInput) => {
    const w = toLagos(value);
    return {
      weekday: weekdays[w.weekday],
      weekdayShort: weekdaysShort[w.weekday],
      day: w.day,
      month: months[w.month],
      monthShort: monthsShort[w.month],
      year: w.year,
    };
  };

  const date = (value: DateInput, style: DateStyle = 'medium') => t(`dates.formats.${style}`, parts(value));

  const time = (value: DateInput) => {
    const w = toLagos(value);
    const hour = w.hour % 12 || 12;
    return `${hour}:${String(w.minute).padStart(2, '0')} ${w.hour < 12 ? t('dates.am') : t('dates.pm')}`;
  };

  const dateTime = (value: DateInput, style: DateStyle = 'short') =>
    t('dates.dateTime', { date: date(value, style), time: time(value) });

  const timeRange = (start: DateInput, end: DateInput) =>
    t('dates.timeRange', { start: time(start), end: time(end) });

  /** "Wed, 10 Dec · 2:00 PM – 5:00 PM", or both dates when it spans days. */
  const range = (start: DateInput, end: DateInput, style: DateStyle = 'short') =>
    isSameLagosDay(start, end)
      ? t('dates.dateTime', { date: date(start, style), time: timeRange(start, end) })
      : t('dates.timeRange', { start: dateTime(start, style), end: dateTime(end, style) });

  const relative = (value: DateInput) => {
    const now = new Date();
    const minutes = Math.floor((now.getTime() - new Date(value).getTime()) / 60000);
    if (minutes < 1) return t('dates.justNow');
    if (minutes < 60) return t('dates.minutesAgo', { count: minutes });
    if (minutes < 60 * 24 && isSameLagosDay(value, now)) return t('dates.hoursAgo', { count: Math.floor(minutes / 60) });
    const days = dayDifference(value, now);
    if (days <= 1) return t('dates.yesterday');
    if (days < 7) return t('dates.daysAgo', { count: days });
    return date(value, 'medium');
  };

  /** "Today", "Tomorrow", "In 3 days" — or null when the date has passed. */
  const countdown = (value: DateInput) => {
    const days = dayDifference(new Date(), value);
    if (days < 0) return null;
    if (days === 0) return t('dates.today');
    if (days === 1) return t('dates.tomorrow');
    return t('dates.inDays', { count: days });
  };

  const badge = (value: DateInput) => {
    const w = toLagos(value);
    return { month: monthsShort[w.month], day: w.day };
  };

  const number = (value: number | null | undefined) => numberFormat.format(value ?? 0);

  return { date, time, dateTime, timeRange, range, relative, countdown, badge, number, months, weekdaysShort };
}

export type Formatter = ReturnType<typeof useFormat>;
