import { EVENT_IMAGES_BUCKET, supabase } from '../lib/supabase';
import { addDays } from '../lib/datetime';
import type { Audience, CampusEvent, EventStatus, VenueConflict } from '../types';

export const EVENT_SELECT =
  '*, category:categories(id, name, slug, color, icon), department:departments(id, name, code)';

export type WhenFilter = 'upcoming' | 'week' | 'month' | 'past' | 'all';
export type SortOrder = 'soonest' | 'popular' | 'newest';

export interface EventFilters {
  search?: string;
  categoryId?: string | null;
  departmentId?: number | null;
  when?: WhenFilter;
  sort?: SortOrder;
  limit?: number;
  offset?: number;
}

/** Characters that would break PostgREST's filter syntax are dropped from searches. */
export function cleanSearch(value: string): string {
  return value.replace(/[%*,()\\:"']/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

export async function listEvents(filters: EventFilters = {}): Promise<{ events: CampusEvent[]; total: number }> {
  const { search, categoryId, departmentId, when = 'upcoming', sort = 'soonest', limit = 12, offset = 0 } = filters;
  const now = new Date();
  let query = supabase.from('events').select(EVENT_SELECT, { count: 'exact' }).in('status', ['published', 'completed']);

  if (when === 'upcoming') query = query.gte('end_date', now.toISOString());
  if (when === 'week') query = query.gte('end_date', now.toISOString()).lte('start_date', addDays(now, 7).toISOString());
  if (when === 'month') query = query.gte('end_date', now.toISOString()).lte('start_date', addDays(now, 30).toISOString());
  if (when === 'past') query = query.lt('end_date', now.toISOString());

  if (categoryId) query = query.eq('category_id', categoryId);
  if (departmentId) query = query.eq('department_id', departmentId);

  const term = search ? cleanSearch(search) : '';
  if (term) {
    const like = `%${term}%`;
    query = query.or(`title.ilike.${like},description.ilike.${like},venue.ilike.${like},organizer_name.ilike.${like}`);
  }

  if (sort === 'popular') query = query.order('registration_count', { ascending: false }).order('start_date');
  else if (sort === 'newest') query = query.order('created_at', { ascending: false });
  else query = query.order('start_date', { ascending: when !== 'past' });

  const { data, error, count } = await query.range(offset, offset + limit - 1);
  if (error) throw error;
  return { events: (data ?? []) as CampusEvent[], total: count ?? 0 };
}

export async function getEvent(id: string): Promise<CampusEvent | null> {
  const { data, error } = await supabase
    .from('events')
    .select(`${EVENT_SELECT}, venue_info:venues(id, name, location, capacity)`)
    .eq('id', id)
    .maybeSingle();
  if (error) {
    // An id that is not a valid UUID simply means "not found".
    if (error.code === '22P02') return null;
    throw error;
  }
  return data as CampusEvent | null;
}

/** Published events overlapping a date range — for the calendar. */
export async function listCalendarEvents(from: Date, to: Date): Promise<CampusEvent[]> {
  const { data, error } = await supabase
    .from('events')
    .select(EVENT_SELECT)
    .in('status', ['published', 'completed', 'cancelled'])
    .lt('start_date', to.toISOString())
    .gte('end_date', from.toISOString())
    .order('start_date')
    .limit(500);
  if (error) throw error;
  return (data ?? []) as CampusEvent[];
}

/** Number of upcoming published events in each category. */
export async function upcomingCountsByCategory(): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from('events')
    .select('category_id')
    .eq('status', 'published')
    .gte('end_date', new Date().toISOString());
  if (error) throw error;
  const counts: Record<string, number> = {};
  for (const row of data ?? []) {
    if (row.category_id) counts[row.category_id] = (counts[row.category_id] ?? 0) + 1;
  }
  return counts;
}

export async function homeStats(): Promise<{ upcoming: number; registrations: number }> {
  const { data, error } = await supabase
    .from('events')
    .select('registration_count, end_date')
    .in('status', ['published', 'completed']);
  if (error) throw error;
  const now = Date.now();
  let upcoming = 0;
  let registrations = 0;
  for (const row of data ?? []) {
    registrations += Number(row.registration_count ?? 0);
    if (new Date(row.end_date).getTime() >= now) upcoming += 1;
  }
  return { upcoming, registrations };
}

// ------------------------------------------------------------ organisers

export async function listMyEvents(userId: string): Promise<CampusEvent[]> {
  const { data, error } = await supabase
    .from('events')
    .select(EVENT_SELECT)
    .eq('created_by', userId)
    .order('start_date', { ascending: false });
  if (error) throw error;
  return (data ?? []) as CampusEvent[];
}

export async function listAllEvents(filters: { status?: EventStatus | 'all'; search?: string } = {}): Promise<CampusEvent[]> {
  let query = supabase.from('events').select(EVENT_SELECT).order('start_date', { ascending: false }).limit(300);
  if (filters.status && filters.status !== 'all') query = query.eq('status', filters.status);
  const term = filters.search ? cleanSearch(filters.search) : '';
  if (term) query = query.or(`title.ilike.%${term}%,organizer_name.ilike.%${term}%,venue.ilike.%${term}%`);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as CampusEvent[];
}

export interface EventInput {
  title: string;
  description: string | null;
  category_id: string | null;
  department_id: number | null;
  start_date: string;
  end_date: string;
  registration_deadline: string | null;
  venue_id: string | null;
  venue: string | null;
  max_attendees: number;
  audience: Audience;
  registration_open: boolean;
  image_url: string | null;
  status: EventStatus;
}

export async function createEvent(input: EventInput, userId: string): Promise<CampusEvent> {
  const { data, error } = await supabase
    .from('events')
    .insert({ ...input, created_by: userId })
    .select(EVENT_SELECT)
    .single();
  if (error) throw error;
  return data as CampusEvent;
}

export async function updateEvent(id: string, patch: Partial<EventInput>): Promise<CampusEvent> {
  const { data, error } = await supabase.from('events').update(patch).eq('id', id).select(EVENT_SELECT).single();
  if (error) throw error;
  return data as CampusEvent;
}

export async function setEventStatus(id: string, status: EventStatus): Promise<void> {
  const { error } = await supabase.from('events').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function deleteEvent(id: string): Promise<void> {
  const { error } = await supabase.from('events').delete().eq('id', id);
  if (error) throw error;
}

export async function venueConflicts(venueId: string, start: string, end: string, excludeId?: string): Promise<VenueConflict[]> {
  const { data, error } = await supabase.rpc('get_venue_conflicts', {
    p_venue_id: venueId,
    p_start: start,
    p_end: end,
    p_exclude_event: excludeId ?? null,
  });
  if (error) throw error;
  return (data ?? []) as VenueConflict[];
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** Uploads a cover picture into the user's own folder and returns its public address. */
export async function uploadEventImage(file: File, userId: string): Promise<string> {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(EVENT_IMAGES_BUCKET).upload(path, file, {
    cacheControl: '31536000',
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;
  return supabase.storage.from(EVENT_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl;
}
