import { supabase } from '../lib/supabase';
import { cleanSearch } from './events';
import { PROFILE_SELECT } from './auth';
import { invalidateReferenceData } from './reference';
import type { AdminStats, Category, Department, Profile, Role, Venue } from '../types';

export async function getAdminStats(): Promise<AdminStats> {
  const { data, error } = await supabase.rpc('admin_stats');
  if (error) throw error;
  return data as AdminStats;
}

export async function listUsers(filters: { search?: string; role?: Role | 'all' } = {}): Promise<Profile[]> {
  let query = supabase.from('profiles').select(PROFILE_SELECT).order('created_at', { ascending: false }).limit(500);
  if (filters.role && filters.role !== 'all') query = query.eq('role', filters.role);
  const term = filters.search ? cleanSearch(filters.search) : '';
  if (term) {
    query = query.or(
      `full_name.ilike.%${term}%,email.ilike.%${term}%,matric_number.ilike.%${term}%,staff_id.ilike.%${term}%`,
    );
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Profile[];
}

export async function listPendingLecturers(): Promise<Profile[]> {
  return listUsers({ role: 'pending_lecturer' });
}

export async function updateUser(id: string, patch: { role?: Role; is_active?: boolean }): Promise<void> {
  const { error } = await supabase.from('profiles').update(patch).eq('id', id);
  if (error) throw error;
}

export function approveLecturer(id: string) {
  return updateUser(id, { role: 'staff', is_active: true });
}

/** Removes the login and the profile, so a rejected lecturer leaves nothing behind. */
export async function deleteUser(id: string): Promise<void> {
  const { error } = await supabase.rpc('admin_delete_user', { p_user_id: id });
  if (error) throw error;
}

export type BroadcastAudience = 'all' | 'students' | 'staff' | 'department';

export async function broadcast(title: string, message: string, audience: BroadcastAudience, departmentId: number | null) {
  const { data, error } = await supabase.rpc('admin_broadcast', {
    p_title: title,
    p_message: message,
    p_audience: audience,
    p_department_id: audience === 'department' ? departmentId : null,
  });
  if (error) throw error;
  return Number(data ?? 0);
}

// ------------------------------------------------------------ reference data

type Table = 'categories' | 'venues' | 'departments';

async function saveRow<T>(table: Table, row: Partial<T> & { id?: string | number }) {
  const { id, ...values } = row;
  const { error } = id
    ? await supabase.from(table).update(values).eq('id', id)
    : await supabase.from(table).insert(values);
  invalidateReferenceData();
  if (error) throw error;
}

async function deleteRow(table: Table, id: string | number) {
  const { error } = await supabase.from(table).delete().eq('id', id);
  invalidateReferenceData();
  if (error) throw error;
}

export const saveCategory = (row: Partial<Category>) => saveRow<Category>('categories', row);
export const deleteCategory = (id: string) => deleteRow('categories', id);
export const saveVenue = (row: Partial<Venue>) => saveRow<Venue>('venues', row);
export const deleteVenue = (id: string) => deleteRow('venues', id);
export const saveDepartment = (row: Partial<Department>) => saveRow<Department>('departments', row);
export const deleteDepartment = (id: number) => deleteRow('departments', id);
