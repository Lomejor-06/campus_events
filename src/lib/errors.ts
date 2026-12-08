import type { TFunction } from 'i18next';

// Error codes raised by the database rules (see the migration file).
const DB_CODES = [
  'EVENT_FULL',
  'REGISTRATION_CLOSED',
  'DEPARTMENT_ONLY',
  'VENUE_CONFLICT',
  'TOO_LATE_TO_CANCEL',
  'ACCOUNT_INACTIVE',
  'EVENT_NOT_FOUND',
  'END_BEFORE_START',
  'DEPARTMENT_REQUIRED',
  'TICKET_NOT_FOUND',
  'NOT_ALLOWED',
  'CANNOT_DELETE_SELF',
  'SUPERADMIN_PROTECTED',
  'EMPTY_MESSAGE',
] as const;

export type DbErrorCode = (typeof DB_CODES)[number];

interface ErrorLike {
  message?: string;
  code?: string;
  details?: string;
  hint?: string;
  status?: number;
}

export function dbErrorCode(error: unknown): DbErrorCode | null {
  const message = (error as ErrorLike | null)?.message ?? '';
  return DB_CODES.find((code) => message === code || message.startsWith(`${code}:`)) ?? null;
}

/** Turns any error from Supabase or the browser into a friendly, translated sentence. */
export function errorMessage(error: unknown, t: TFunction): string {
  if (!error) return t('errors.generic');
  const e = (typeof error === 'object' ? error : { message: String(error) }) as ErrorLike;
  const message = e.message ?? '';

  const code = dbErrorCode(error);
  if (code) return t(`errors.codes.${code}`, { title: e.details ?? '' });

  if (/failed to fetch|networkerror|load failed|network request failed/i.test(message)) return t('errors.network');
  if (/invalid login credentials/i.test(message)) return t('errors.auth.invalidCredentials');
  if (/email not confirmed/i.test(message)) return t('errors.auth.emailNotConfirmed');
  if (/already (been )?registered|user already exists/i.test(message)) return t('errors.auth.alreadyRegistered');
  if (/password should|weak password|password is too weak|pwned/i.test(message)) return t('errors.auth.weakPassword');
  if (e.status === 429 || /rate limit|too many requests/i.test(message)) return t('errors.auth.rateLimited');
  if (/jwt expired|refresh token|session (is )?(missing|expired)/i.test(message)) return t('errors.auth.sessionExpired');
  if (/super-admin/i.test(message)) return t('errors.codes.SUPERADMIN_PROTECTED');
  if (/your own role|deactivate your own/i.test(message)) return t('errors.ownRole');
  if (e.code === '42501' || /row-level security|permission denied|only administrators/i.test(message)) return t('errors.permission');
  if (e.code === '23505' || /duplicate key/i.test(message)) return t('errors.duplicate');
  if (e.code === 'PGRST116') return t('errors.notFound');

  console.error(error);
  return t('errors.generic');
}
