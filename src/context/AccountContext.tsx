import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  ensureProfile,
  friendlyAccountError,
  loadEntitlements,
  loadRecentRuns,
  safePhotoUrl,
  saveCompletedRun,
  type EntitlementStatus,
  type RunRecord,
  type UserProfile,
} from '../lib/accounts';
import type { GameState } from '../lib/gameGlobals';

export interface AccountUserSummary {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  emailVerified: boolean;
}

interface AccountContextValue {
  ready: boolean;
  user: AccountUserSummary | null;
  profile: UserProfile | null;
  entitlements: EntitlementStatus;
  runs: RunRecord[];
  busy: boolean;
  error: string;
  syncNote: string;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  recordCompletedRun: (runState: GameState, runnerId: number) => Promise<void>;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [entitlements, setEntitlements] = useState<EntitlementStatus>({ tier: 'free', features: [] });
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [syncNote, setSyncNote] = useState('');
  const lastSyncedRef = useRef<string>('');

  useEffect(() => {
    try {
      lastSyncedRef.current = localStorage.getItem('ak_last_synced_run') || '';
    } catch {}
  }, []);

  const hydrateUser = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      setEntitlements({ tier: 'free', features: [] });
      setRuns([]);
      setSyncNote('');
      setBusy(false);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const p = await ensureProfile(user);
      const [ent, recent] = await Promise.all([
        loadEntitlements(user.uid),
        loadRecentRuns(user.uid),
      ]);
      setProfile(p);
      setEntitlements(ent);
      setRuns(recent);
    } catch (err) {
      setError(friendlyAccountError(err, 'Could not load your account right now.'));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setReady(true);
      void hydrateUser(user);
    });
    return unsub;
  }, [hydrateUser]);

  const signIn = useCallback(async () => {
    setBusy(true);
    setError('');
    setSyncNote('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(friendlyAccountError(err, 'Google sign-in failed. Please try again.'));
      setBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setBusy(true);
    setError('');
    setSyncNote('');
    try {
      await fbSignOut(auth);
    } catch (err) {
      setError(friendlyAccountError(err, 'Could not sign out. Please try again.'));
    } finally {
      setBusy(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!firebaseUser) return;
    await hydrateUser(firebaseUser);
  }, [firebaseUser, hydrateUser]);

  const recordCompletedRun = useCallback(
    async (runState: GameState, runnerId: number) => {
      if (!firebaseUser || !profile) return;
      setSyncNote('Saving run to account…');
      try {
        const res = await saveCompletedRun(firebaseUser, runState, runnerId, lastSyncedRef.current);
        if (!res) {
          setSyncNote('');
          return;
        }
        lastSyncedRef.current = res.runSig;
        try {
          localStorage.setItem('ak_last_synced_run', res.runSig);
        } catch {}
        setProfile((prev) => (prev ? { ...prev, ...res.stats } : prev));
        setRuns((prev) => [res.run, ...prev].slice(0, 10));
        setSyncNote('Run saved to your account.');
        setError('');
      } catch (err) {
        setSyncNote('');
        setError(friendlyAccountError(err, 'Could not save this run to your account.'));
      }
    },
    [firebaseUser, profile],
  );

  const userSummary: AccountUserSummary | null = firebaseUser
    ? {
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName || 'Player',
        email: firebaseUser.email || '',
        photoURL: safePhotoUrl(firebaseUser.photoURL),
        emailVerified: Boolean(firebaseUser.emailVerified),
      }
    : null;

  return (
    <AccountContext.Provider
      value={{
        ready,
        user: userSummary,
        profile,
        entitlements,
        runs,
        busy,
        error,
        syncNote,
        signIn,
        signOut,
        refresh,
        recordCompletedRun,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount must be used inside AccountProvider');
  return ctx;
}
