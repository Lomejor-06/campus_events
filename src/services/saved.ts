import { supabase } from '../lib/supabase';
import { EVENT_SELECT } from './events';
import type { SavedEvent } from '../types';

export async function isEventSaved(eventId: string, userId: string): Promise<boolean> {
  const { count, error } = await supabase
    .from('saved_events')
    .select('id', { count: 'exact', head: true })
    .eq('event_id', eventId)
    .eq('user_id', userId);
  if (error) throw error;
  return (count ?? 0) > 0;
}

export async function saveEvent(eventId: string, userId: string): Promise<void> {
  const { error } = await supabase.from('saved_events').upsert(
    { event_id: eventId, user_id: userId },
    { onConflict: 'user_id,event_id', ignoreDuplicates: true },
  );
  if (error) throw error;
}

export async function unsaveEvent(eventId: string, userId: string): Promise<void> {
  const { error } = await supabase.from('saved_events').delete().eq('event_id', eventId).eq('user_id', userId);
  if (error) throw error;
}

export async function listSavedEvents(userId: string): Promise<SavedEvent[]> {
  const { data, error } = await supabase
    .from('saved_events')
    .select(`*, event:events(${EVENT_SELECT})`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as SavedEvent[]).filter((s) => s.event);
}

export async function countSavedEvents(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('saved_events')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);
  if (error) throw error;
  return count ?? 0;
}
