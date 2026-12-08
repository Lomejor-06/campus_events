import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** False when the .env.local file is missing, so the app can explain what to do. */
export const isSupabaseConfigured = Boolean(url && anonKey);

/** True when the app talks to the local demo database started with `npm run db:start`. */
export const isLocalDatabase = Boolean(url && /127\.0\.0\.1|localhost/.test(url));

export const supabase = createClient(url || 'http://127.0.0.1:55421', anonKey || 'missing-anon-key', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export const EVENT_IMAGES_BUCKET = 'event-images';
