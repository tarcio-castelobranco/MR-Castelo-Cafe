import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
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

export const AUTHORIZED_ADMIN_EMAILS = ['tarciocastelo@gmail.com'];

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return AUTHORIZED_ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  firebaseAdminReady: boolean;
  authReady: boolean;
  signingIn: boolean;
  adminGisSession: AdminGisSession | null;
  setAdminGisSession: (session: AdminGisSession | null) => void;
  clearAdminGisSession: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleIdToken: (idToken: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [firebaseIsAdmin, setFirebaseIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [adminGisSession, setAdminGisSession] = useState<AdminGisSession | null>(null);

  const syncUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setFirebaseIsAdmin(false);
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
      const isBootstrapAdmin = emailVerified && isAuthorizedAdminEmail(firebaseUser.email);

      if (isBootstrapAdmin) {
        setFirebaseIsAdmin(true);
      } else {
        const roleDoc = await getUserRole(firebaseUser.uid);
        setFirebaseIsAdmin(Boolean(emailVerified && roleDoc?.role === 'admin'));
      }
    } catch (err) {
      console.error('Erro ao sincronizar perfil:', err);
      setFirebaseIsAdmin(Boolean(firebaseUser.emailVerified && isAuthorizedAdminEmail(firebaseUser.email)));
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
      googleAuthProvider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, googleAuthProvider);
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signInWithGoogleIdToken = useCallback(async (idToken: string): Promise<boolean> => {
    try {
      const credential = GoogleAuthProvider.credential(idToken);
      await signInWithCredential(auth, credential);
      return true;
    } catch {
      return false;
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

  const isAdmin =
    firebaseIsAdmin || Boolean(adminGisSession && isAuthorizedAdminEmail(adminGisSession.email));

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        firebaseAdminReady: firebaseIsAdmin,
        authReady,
        signingIn,
        adminGisSession,
        setAdminGisSession,
        clearAdminGisSession,
        signInWithGoogle,
        signInWithGoogleIdToken,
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
