// LASUSTECH runs on West Africa Time (Africa/Lagos, UTC+1, no daylight saving).
// Every date in the app is shown and entered in Lagos time, whatever the
// visitor's computer clock is set to.

const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface WallClock {
  year: number;
  /** 0 = January */
  month: number;
  day: number;
  /** 0 = Sunday */
  weekday: number;
  hour: number;
  minute: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function toDate(value: Date | string | number): Date {
  return value instanceof Date ? value : new Date(value);
}

/** The Lagos wall-clock reading for an instant. */
export function toLagos(value: Date | string | number): WallClock {
  const shifted = new Date(toDate(value).getTime() + LAGOS_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
    weekday: shifted.getUTCDay(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

/** 'YYYY-MM-DD' of the Lagos calendar day. */
export function lagosDayKey(value: Date | string | number): string {
  const w = toLagos(value);
  return `${w.year}-${pad(w.month + 1)}-${pad(w.day)}`;
}

/** Value for <input type="datetime-local"> in Lagos time. */
export function toInputValue(value: string | null | undefined): string {
  if (!value) return '';
  const w = toLagos(value);
  return `${w.year}-${pad(w.month + 1)}-${pad(w.day)}T${pad(w.hour)}:${pad(w.minute)}`;
}

/** Turns a datetime-local value (Lagos time) into an ISO timestamp. */
export function fromInputValue(value: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number);
  return new Date(Date.UTC(y, mo - 1, d, h, mi) - LAGOS_OFFSET_MS).toISOString();
}

/** 'YYYY-MM-DDTHH:mm:ss' Lagos wall-clock text, used by the calendar. */
export function toWallClockString(value: Date | string | number): string {
  const w = toLagos(value);
  return `${w.year}-${pad(w.month + 1)}-${pad(w.day)}T${pad(w.hour)}:${pad(w.minute)}:00`;
}

/** Midnight (Lagos) at the start of the day containing `value`. */
export function startOfLagosDay(value: Date | string | number): Date {
  const w = toLagos(value);
  return new Date(Date.UTC(w.year, w.month, w.day) - LAGOS_OFFSET_MS);
}

export function addDays(value: Date | string | number, days: number): Date {
  return new Date(toDate(value).getTime() + days * DAY_MS);
}

/** Whole Lagos calendar days from `from` to `to` (0 = same day). */
export function dayDifference(from: Date | string | number, to: Date | string | number): number {
  return Math.round((startOfLagosDay(to).getTime() - startOfLagosDay(from).getTime()) / DAY_MS);
}

export function isSameLagosDay(a: Date | string | number, b: Date | string | number): boolean {
  return lagosDayKey(a) === lagosDayKey(b);
}

/** Compact UTC stamp used by calendar files and links: 20261210T130000Z */
export function toUtcStamp(value: Date | string | number): string {
  return toDate(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}
