import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { fetchProfile, signOut as apiSignOut, updateProfile } from '../services/auth';
import i18n, { setLanguage } from '../i18n';
import { isLanguageCode } from '../i18n/languages';
import { AuthContext, type AuthBlock, type AuthState } from './auth';
import type { LanguageCode, Profile } from '../types';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [blocked, setBlocked] = useState<AuthBlock>(null);

  useEffect(() => {
    let active = true;
    let lastUserId: string | null | undefined;

    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      const userId = next?.user.id ?? null;
      if (userId === lastUserId && event !== 'USER_UPDATED') return;
      lastUserId = userId;

      // Supabase must not be called from inside this callback, so wait a tick.
      setTimeout(async () => {
        if (!active) return;
        if (!userId) {
          setProfileState(null);
          setReady(true);
          return;
        }
        let loaded: Profile | null = null;
        try {
          loaded = await fetchProfile(userId);
        } catch (error) {
          console.error('Could not load profile', error);
        }
        if (!active) return;

        // Lecturers waiting for approval and deactivated accounts cannot stay signed in.
        if (loaded && (loaded.role === 'pending_lecturer' || loaded.is_active === false)) {
          setBlocked(loaded.role === 'pending_lecturer' ? 'pending' : 'inactive');
          setProfileState(null);
          await supabase.auth.signOut();
          setReady(true);
          return;
        }

        setProfileState(loaded);
        setReady(true);
        if (loaded && event === 'SIGNED_IN' && isLanguageCode(loaded.preferred_language) && loaded.preferred_language !== i18n.language) {
          void setLanguage(loaded.preferred_language);
        }
      }, 0);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user.id ?? null;

  const refreshProfile = useCallback(async () => {
    if (!userId) return;
    const loaded = await fetchProfile(userId);
    setProfileState(loaded);
  }, [userId]);

  const saveLanguage = useCallback(
    async (code: LanguageCode) => {
      await setLanguage(code);
      if (!userId || profile?.preferred_language === code) return;
      try {
        setProfileState(await updateProfile(userId, { preferred_language: code }));
      } catch (error) {
        console.error('Could not save language preference', error);
      }
    },
    [userId, profile?.preferred_language],
  );

  const signOut = useCallback(async () => {
    try {
      await apiSignOut();
    } finally {
      setProfileState(null);
      setSession(null);
    }
  }, []);

  const clearBlocked = useCallback(() => setBlocked(null), []);

  const value = useMemo<AuthState>(() => {
    const role = profile?.role;
    const active = profile?.is_active !== false;
    return {
      session,
      user: session?.user ?? null,
      profile,
      loading: !ready,
      isStaff: active && (role === 'staff' || role === 'admin'),
      isAdmin: active && role === 'admin',
      blocked,
      clearBlocked,
      refreshProfile,
      setProfile: setProfileState,
      saveLanguage,
      signOut,
    };
  }, [session, profile, ready, blocked, clearBlocked, refreshProfile, saveLanguage, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
