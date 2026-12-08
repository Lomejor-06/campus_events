import { createContext, useContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { LanguageCode, Profile } from '../types';

/** Why the last sign-in was refused (lecturer not approved yet, or account switched off). */
export type AuthBlock = 'pending' | 'inactive' | null;

export interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isStaff: boolean;
  isAdmin: boolean;
  blocked: AuthBlock;
  clearBlocked: () => void;
  refreshProfile: () => Promise<void>;
  setProfile: (profile: Profile) => void;
  saveLanguage: (code: LanguageCode) => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}
