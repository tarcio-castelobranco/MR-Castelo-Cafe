import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { getUserRole, upsertProfile } from '../services/storeService';
import type { Profile } from '../types/store';

export interface AdminGisSession {
  name: string;
  email: string;
  picture: string;
  sessionToken: string;
}

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  authReady: boolean;
  signingIn: boolean;
  adminGisSession: AdminGisSession | null;
  setAdminGisSession: (session: AdminGisSession | null) => void;
  clearAdminGisSession: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const BOOTSTRAP_ADMIN_EMAIL = 'tarciocastelo@gmail.com';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [adminGisSession, setAdminGisSession] = useState<AdminGisSession | null>(null);

  const syncUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }

    try {
      const synced = await upsertProfile({
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Cliente',
        email: firebaseUser.email || '',
      });
      setProfile(synced);

      const emailVerified = firebaseUser.emailVerified;
      const isBootstrapAdmin =
        emailVerified && firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;

      if (isBootstrapAdmin) {
        setIsAdmin(true);
      } else {
        const roleDoc = await getUserRole(firebaseUser.uid);
        setIsAdmin(Boolean(emailVerified && roleDoc?.role === 'admin'));
      }
    } catch (err) {
      console.error('Erro ao sincronizar perfil:', err);
      setIsAdmin(
        Boolean(firebaseUser.emailVerified && firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL)
      );
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      await syncUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, [syncUser]);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } finally {
      setSigningIn(false);
    }
  }, []);

  const clearAdminGisSession = useCallback(async () => {
    setAdminGisSession(null);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignora erro de rede ao encerrar sessão local
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await clearAdminGisSession();
    await signOut(auth);
  }, [clearAdminGisSession]);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await syncUser(auth.currentUser);
    }
  }, [syncUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        authReady,
        signingIn,
        adminGisSession,
        setAdminGisSession,
        clearAdminGisSession,
        signInWithGoogle,
        signOutUser,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
