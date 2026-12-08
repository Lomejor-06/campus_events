import { supabase } from '../lib/supabase';
import { EVENT_SELECT } from './events';
import type { CheckInResult, Registration } from '../types';

export async function getMyRegistration(eventId: string, userId: string): Promise<Registration | null> {
  const { data, error } = await supabase
    .from('registrations')
    .select('*')
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data as Registration | null;
}

/** The database checks capacity, deadline, department rules and issues the ticket. */
export async function registerForEvent(eventId: string, userId: string): Promise<Registration> {
  const { data, error } = await supabase
    .from('registrations')
    .insert({ event_id: eventId, user_id: userId })
    .select('*')
    .single();
  if (error) throw error;
  return data as Registration;
}

export async function cancelRegistration(eventId: string, userId: string): Promise<void> {
  const { error } = await supabase.from('registrations').delete().eq('event_id', eventId).eq('user_id', userId);
  if (error) throw error;
}

export async function listMyRegistrations(userId: string): Promise<Registration[]> {
  const { data, error } = await supabase
    .from('registrations')
    .select(`*, event:events(${EVENT_SELECT})`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as Registration[]).filter((r) => r.event);
}

export async function listAttendees(eventId: string): Promise<Registration[]> {
  const { data, error } = await supabase
    .from('registrations')
    .select('*, profile:profiles(id, full_name, email, matric_number, staff_id, phone, role, department:departments(name, code))')
    .eq('event_id', eventId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Registration[];
}

export async function checkInTicket(eventId: string, code: string): Promise<CheckInResult> {
  const { data, error } = await supabase.rpc('check_in_ticket', { p_event_id: eventId, p_code: code.trim() });
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as CheckInResult | undefined;
  if (!row) throw new Error('TICKET_NOT_FOUND');
  return row;
}

export async function undoCheckIn(registrationId: string): Promise<void> {
  const { error } = await supabase.from('registrations').update({ checked_in_at: null }).eq('id', registrationId);
  if (error) throw error;
}

export async function removeRegistration(registrationId: string): Promise<void> {
  const { error } = await supabase.from('registrations').delete().eq('id', registrationId);
  if (error) throw error;
}
