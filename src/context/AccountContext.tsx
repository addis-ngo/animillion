import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { billing, type EntitlementStatus as BillingStatus } from '../lib/premium';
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
  entitlementsReady: boolean;
  billingError: string;
  checkoutNotice: string;
  runs: RunRecord[];
  busy: boolean;
  error: string;
  syncNote: string;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  recordCompletedRun: (runState: GameState, runnerId: number, isUnlimited?: boolean) => Promise<void>;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [entitlements, setEntitlements] = useState<EntitlementStatus>({ tier: 'free', features: [] });
  const [entitlementsReady, setEntitlementsReady] = useState(false);
  const [billingError, setBillingError] = useState('');
  const [checkoutNotice, setCheckoutNotice] = useState('');
  const checkoutHandled = useRef('');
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
      setEntitlementsReady(true);
      setBillingError('');
      setRuns([]);
      setSyncNote('');
      setBusy(false);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const status = await loadEntitlements(user);
      if (auth.currentUser?.uid !== user.uid) return;
      setEntitlements(status);
      setBillingError('');
    } catch (err) {
      if (auth.currentUser?.uid !== user.uid) return;
      setEntitlements({ tier: 'free', features: [] });
      setBillingError(err instanceof Error ? err.message : 'Upgrades are unavailable right now.');
    } finally {
      if (auth.currentUser?.uid === user.uid) setEntitlementsReady(true);
    }
    try {
      const p = await ensureProfile(user);
      const recent = await loadRecentRuns(user.uid);
      if (auth.currentUser?.uid !== user.uid) return;
      setProfile(p);
      setRuns(recent);
    } catch (err) {
      if (auth.currentUser?.uid === user.uid) setError(friendlyAccountError(err, 'Could not load your account right now.'));
    } finally {
      if (auth.currentUser?.uid === user.uid) setBusy(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setReady(true);
      setEntitlementsReady(false);
      setEntitlements({ tier: 'free', features: [] });
      setBillingError('');
      void hydrateUser(user);
    });
    return unsub;
  }, [hydrateUser]);

  useEffect(() => {
    if (!ready || !entitlementsReady) return;
    const url = new URL(window.location.href);
    const outcome = url.searchParams.get('upgrade');
    if (!outcome) return;
    const clear = () => {
      url.searchParams.delete('upgrade');
      url.searchParams.delete('session_id');
      window.history.replaceState({}, '', url);
    };
    if (outcome === 'cancelled') {
      setCheckoutNotice('Checkout cancelled. No purchase was made.');
      clear();
      return;
    }
    const sessionId = url.searchParams.get('session_id');
    if (outcome !== 'success' || !sessionId) return;
    if (!firebaseUser) {
      setCheckoutNotice('Sign in to the account used at checkout to confirm your purchase.');
      return;
    }
    const attempt = sessionId + ':' + firebaseUser.uid;
    if (checkoutHandled.current === attempt) return;
    checkoutHandled.current = attempt;
    setCheckoutNotice('Confirming your purchase…');
    void billing<BillingStatus>(firebaseUser, 'confirm', { sessionId }).then((status) => {
      if (auth.currentUser?.uid !== firebaseUser.uid) return;
      setEntitlements(status);
      setBillingError('');
      setCheckoutNotice('One Animillion Unlimited is active.');
      clear();
    }).catch((err: unknown) => {
      setCheckoutNotice(err instanceof Error ? err.message : 'Could not confirm your purchase. Refresh to try again.');
    });
  }, [ready, entitlementsReady, firebaseUser]);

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
    async (runState: GameState, runnerId: number, isUnlimited = false) => {
      if (!firebaseUser || !profile) return;
      try {
        const res = await saveCompletedRun(firebaseUser, runState, runnerId, lastSyncedRef.current, isUnlimited);
        if (!res) {
          setSyncNote('');
          return;
        }
        lastSyncedRef.current = res.runSig;
        try {
          localStorage.setItem('ak_last_synced_run', res.runSig);
        } catch {}
        if (Object.keys(res.stats).length) {
          setProfile((prev) => (prev ? { ...prev, ...res.stats } : prev));
        }
        if (res.run) {
          setRuns((prev) => [res.run!, ...prev.filter((x) => x.dayKey !== res.run!.dayKey)].slice(0, 10));
          setSyncNote('Daily run saved to your account.');
        } else if (res.stats.bestDistance !== undefined) {
          setSyncNote('New best score saved!');
        } else {
          setSyncNote('');
        }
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
        entitlementsReady,
        billingError,
        checkoutNotice,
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
