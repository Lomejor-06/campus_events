import { supabase } from '../lib/supabase';
import type { LanguageCode, Profile } from '../types';

export const PROFILE_SELECT = '*, department:departments(id, name, code, college)';

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select(PROFILE_SELECT).eq('id', userId).maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) throw error;
  return data;
}

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  role: 'student' | 'pending_lecturer';
  departmentId: number;
  matricNumber?: string;
  staffId?: string;
  phone?: string;
  preferredLanguage: LanguageCode;
}

/** The profile row is created by the database (handle_new_user trigger) from this metadata. */
export async function signUp(input: SignUpInput) {
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: {
      emailRedirectTo: `${window.location.origin}/login`,
      data: {
        full_name: input.fullName.trim(),
        role: input.role,
        department_id: String(input.departmentId),
        matric_number: input.role === 'student' ? input.matricNumber?.trim() || null : null,
        staff_id: input.role === 'pending_lecturer' ? input.staffId?.trim() || null : null,
        phone: input.phone?.trim() || null,
        preferred_language: input.preferredLanguage,
      },
    },
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export type ProfileUpdate = Partial<
  Pick<Profile, 'full_name' | 'phone' | 'department_id' | 'matric_number' | 'staff_id' | 'preferred_language'>
>;

export async function updateProfile(userId: string, patch: ProfileUpdate): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').update(patch).eq('id', userId).select(PROFILE_SELECT).single();
  if (error) throw error;
  return data as Profile;
}

export async function changePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw error;
}

/** 0–4, used by the password strength meter. */
export function passwordScore(password: string): number {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;
  return Math.max(1, Math.min(4, score));
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
