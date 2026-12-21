import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  limit,
  runTransaction,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

const TIER_RANK = { common: 1, uncommon: 2, rare: 3, mythic: 4, legendary: 5 };
const MAX_DISPLAY_NAME = 120;
const MAX_EMAIL = 254;
const MAX_PHOTO_URL = 512;
const MAX_BEST_ANSWER = 100;
const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const DAY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

const listeners = new Set();
const state = {
  ready: false,
  available: false,
  user: null,
  profile: null,
  entitlements: { tier: 'free', features: [] },
  runs: [],
  busy: false,
  error: '',
  syncNote: '',
  lastSyncedKey: '',
};
let profilePromise = null;
let savingRun = false;

try {
  state.lastSyncedKey = localStorage.getItem('ak_last_synced_run') || '';
} catch {}

function notify() {
  for (const fn of listeners) {
    try {
      fn(getState());
    } catch (err) {
      console.error('Account listener error:', err);
    }
  }
}

function getState() {
  return {
    ready: state.ready,
    available: state.available,
    user: state.user
      ? {
          uid: state.user.uid,
          displayName: state.user.displayName || 'Player',
          email: state.user.email || '',
          photoURL: safePhotoUrl(state.user.photoURL),
          emailVerified: Boolean(state.user.emailVerified),
        }
      : null,
    profile: state.profile ? { ...state.profile } : null,
    entitlements: {
      tier: state.entitlements?.tier || 'free',
      features: Array.isArray(state.entitlements?.features) ? [...state.entitlements.features] : [],
    },
    runs: state.runs.map((r) => ({ ...r })),
    busy: state.busy,
    error: state.error,
    syncNote: state.syncNote,
  };
}

function safeStr(val, maxLen) {
  return String(val || '').trim().slice(0, maxLen);
}

function safePhotoUrl(url) {
  const s = safeStr(url, MAX_PHOTO_URL);
  if (!s) return '';
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'https:' ? s : '';
  } catch {
    return '';
  }
}

function handleFirestoreError(error, operationType, path) {
  const current = auth?.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: current?.uid ?? null,
      email: current?.email ?? null,
      emailVerified: current?.emailVerified ?? null,
      isAnonymous: current?.isAnonymous ?? null,
      tenantId: current?.tenantId ?? null,
      providerInfo:
        current?.providerData?.map((provider) => ({
          providerId: provider.providerId ?? null,
          email: provider.email ?? null,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function isQuotaError(error) {
  const msg = error instanceof Error ? error.message : String(error || '');
  return msg.includes('Quota exceeded') || msg.includes('RESOURCE_EXHAUSTED');
}

function friendlyError(error, fallback) {
  const msg = error instanceof Error ? error.message : String(error || '');
  if (isQuotaError(error)) {
    return 'Cloud storage quota reached for today. It resets at midnight Pacific.';
  }
  if (msg.includes('auth/popup-closed-by-user')) {
    return 'Sign-in popup was closed before finishing.';
  }
  if (msg.includes('auth/popup-blocked')) {
    return 'Browser blocked the sign-in popup. Allow popups and try again.';
  }
  if (msg.includes('auth/unauthorized-domain')) {
    return 'This domain is not authorized for Google Sign-In yet.';
  }
  if (msg.includes('auth/network-request-failed') || msg.includes('the client is offline')) {
    return 'Network connection error. Please try again.';
  }
  return fallback;
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

async function ensureProfile(user) {
  if (profilePromise) return profilePromise;
  profilePromise = (async () => {
    const path = `users/${user.uid}`;
    const ref = doc(db, 'users', user.uid);
    const displayName = safeStr(user.displayName || 'Player', MAX_DISPLAY_NAME);
    const email = safeStr(user.email || '', MAX_EMAIL);
    const photoURL = safePhotoUrl(user.photoURL);

    let snap;
    try {
      snap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    if (!snap.exists()) {
      const payload = {
        ownerId: user.uid,
        displayName,
        email,
        photoURL,
        bestScore: 0,
        bestDistance: 0,
        totalRuns: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(ref, payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
      return {
        ownerId: user.uid,
        displayName,
        email,
        photoURL,
        bestScore: 0,
        bestDistance: 0,
        totalRuns: 0,
      };
    }

    const data = snap.data();
    const changed =
      data.displayName !== displayName || data.email !== email || (data.photoURL || '') !== photoURL;
    if (changed && user.emailVerified) {
      try {
        await updateDoc(ref, {
          displayName,
          email,
          photoURL,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
    return {
      ownerId: data.ownerId,
      displayName,
      email,
      photoURL,
      bestScore: Number(data.bestScore) || 0,
      bestDistance: Number(data.bestDistance) || 0,
      totalRuns: Number(data.totalRuns) || 0,
    };
  })().finally(() => {
    profilePromise = null;
  });
  return profilePromise;
}

async function loadEntitlements(uid) {
  const path = `users/${uid}/entitlements/status`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'entitlements', 'status'));
    if (!snap.exists()) return { tier: 'free', features: [] };
    const data = snap.data();
    return {
      tier: typeof data.tier === 'string' ? data.tier : 'free',
      features: Array.isArray(data.features) ? data.features.slice(0, 20).map(String) : [],
    };
  } catch (error) {
    // Missing entitlements doc or denied read gracefully falls back to free tier.
    const msg = error instanceof Error ? error.message : String(error);
    if (!msg.includes('permission') && !msg.includes('PERMISSION_DENIED')) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    return { tier: 'free', features: [] };
  }
}

async function loadRecentRuns(uid) {
  const path = `users/${uid}/runs`;
  try {
    const q = query(collection(db, 'users', uid, 'runs'), where('ownerId', '==', uid), limit(25));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt?.toMillis ? data.createdAt.toMillis() : 0;
      return {
        id: d.id,
        dayKey: String(data.dayKey || ''),
        distance: Number(data.distance) || 0,
        score: Number(data.score) || 0,
        characterId: Number(data.characterId) || 1,
        commonCount: Number(data.commonCount) || 0,
        uncommonCount: Number(data.uncommonCount) || 0,
        rareCount: Number(data.rareCount) || 0,
        mythicCount: Number(data.mythicCount) || 0,
        legendaryCount: Number(data.legendaryCount) || 0,
        bestAnswer: String(data.bestAnswer || ''),
        createdAtMs: ts,
      };
    });
    items.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return items.slice(0, 10);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function hydrateUser(user) {
  if (!user) {
    state.profile = null;
    state.entitlements = { tier: 'free', features: [] };
    state.runs = [];
    state.syncNote = '';
    notify();
    return;
  }
  state.busy = true;
  state.error = '';
  notify();
  try {
    const profile = await ensureProfile(user);
    const [entitlements, runs] = await Promise.all([
      loadEntitlements(user.uid),
      loadRecentRuns(user.uid),
    ]);
    state.profile = profile;
    state.entitlements = entitlements;
    state.runs = runs;
  } catch (error) {
    state.error = friendlyError(error, 'Could not load your account right now.');
  } finally {
    state.busy = false;
    notify();
  }
}

async function signIn() {
  if (!state.available || !auth || !googleProvider) {
    state.error = 'Account sign-in is not configured right now.';
    notify();
    return false;
  }
  state.busy = true;
  state.error = '';
  state.syncNote = '';
  notify();
  try {
    await signInWithPopup(auth, googleProvider);
    return true;
  } catch (error) {
    state.error = friendlyError(error, 'Google sign-in failed. Please try again.');
    state.busy = false;
    notify();
    return false;
  }
}

async function signOut() {
  if (!auth) return;
  state.busy = true;
  state.error = '';
  state.syncNote = '';
  notify();
  try {
    await fbSignOut(auth);
  } catch (error) {
    state.error = friendlyError(error, 'Could not sign out. Please try again.');
  } finally {
    state.busy = false;
    notify();
  }
}

async function refresh() {
  if (!state.user || !db) return;
  await hydrateUser(state.user);
}

function buildRunPayload(runState, runnerId, uid) {
  const dayNum = Number(runState.day);
  const dayKey = new Date(dayNum * 86400000).toISOString().slice(0, 10);
  if (!DAY_REGEX.test(dayKey)) return null;

  const rawDist = Math.max(0, Math.min(5600, Math.round(Number(runState.total) || 0)));
  // Ensure exact integer multiple of 10 to match score * 10 == distance rule.
  const distance = Math.floor(rawDist / 10) * 10;
  const score = Math.round(distance / 10);
  const characterId = runnerId === 2 ? 2 : 1;

  const counts = { common: 0, uncommon: 0, rare: 0, mythic: 0, legendary: 0 };
  let bestAnswer = '';
  let bestRank = 0;

  for (const row of runState.rows || []) {
    const tier = row?.tier;
    if (tier && Object.prototype.hasOwnProperty.call(counts, tier)) {
      counts[tier] += 1;
      const r = TIER_RANK[tier] || 0;
      if (r > bestRank && row.name) {
        bestRank = r;
        bestAnswer = safeStr(row.name, MAX_BEST_ANSWER);
      }
    }
  }

  return {
    ownerId: uid,
    dayKey,
    distance,
    score,
    promptsCompleted: 7,
    characterId,
    commonCount: counts.common,
    uncommonCount: counts.uncommon,
    rareCount: counts.rare,
    mythicCount: counts.mythic,
    legendaryCount: counts.legendary,
    bestAnswer,
  };
}

async function recordCompletedRun(runState, runnerId) {
  if (savingRun) return;
  if (!state.available || !db || !state.user || !runState || !Array.isArray(runState.rows)) return;
  if (runState.rows.length !== 7 || runState.deadline) return;
  if (!state.user.emailVerified) return;

  const uid = state.user.uid;
  if (!ID_REGEX.test(uid)) return;

  const payload = buildRunPayload(runState, runnerId, uid);
  if (!payload) return;

  const runSig = `${uid}:${payload.dayKey}:${payload.distance}:${payload.commonCount}${payload.uncommonCount}${payload.rareCount}${payload.mythicCount}${payload.legendaryCount}:${payload.bestAnswer}`;
  if (state.lastSyncedKey === runSig) return;

  savingRun = true;
  state.syncNote = 'Saving run to account…';
  notify();

  try {
    const profile = state.profile || (await ensureProfile(state.user));
    const userRef = doc(db, 'users', uid);
    const runId = `${payload.dayKey}_${Date.now()}`;
    if (!ID_REGEX.test(runId) || runId.length > 128) return;
    const runRef = doc(db, 'users', uid, 'runs', runId);

    let updatedStats;
    try {
      updatedStats = await runTransaction(db, async (tx) => {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists()) {
          throw new Error('Profile document not ready yet.');
        }
        const cur = userSnap.data();
        const nextBestDistance = Math.max(Number(cur.bestDistance) || 0, payload.distance);
        const nextBestScore = Math.round(nextBestDistance / 10);
        const nextTotalRuns = (Number(cur.totalRuns) || 0) + 1;

        tx.set(runRef, {
          ...payload,
          createdAt: serverTimestamp(),
        });
        tx.update(userRef, {
          bestScore: nextBestScore,
          bestDistance: nextBestDistance,
          totalRuns: nextTotalRuns,
          updatedAt: serverTimestamp(),
        });
        return {
          bestScore: nextBestScore,
          bestDistance: nextBestDistance,
          totalRuns: nextTotalRuns,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/runs/${runId}`);
    }

    state.lastSyncedKey = runSig;
    try {
      localStorage.setItem('ak_last_synced_run', runSig);
    } catch {}

    state.profile = {
      ...profile,
      ...updatedStats,
    };
    state.runs = [
      { id: runId, ...payload, createdAtMs: Date.now() },
      ...state.runs,
    ].slice(0, 10);
    state.syncNote = 'Run saved to your account.';
    state.error = '';
  } catch (error) {
    state.syncNote = '';
    state.error = friendlyError(error, 'Could not save this run to your account.');
  } finally {
    savingRun = false;
    notify();
  }
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

async function init() {
  try {
    const resp = await fetch('/firebase-applet-config.json', { cache: 'no-store' });
    if (!resp.ok) throw new Error('Missing Firebase config');
    const cfg = await resp.json();
    if (!cfg || !cfg.apiKey || !cfg.projectId || !cfg.firestoreDatabaseId) {
      throw new Error('Incomplete Firebase config');
    }

    app = initializeApp(cfg);
    auth = getAuth(app);
    // CRITICAL: Always pass cfg.firestoreDatabaseId explicitly.
    db = getFirestore(app, cfg.firestoreDatabaseId);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    state.available = true;

    testConnection();

    onAuthStateChanged(auth, async (user) => {
      state.user = user || null;
      state.ready = true;
      await hydrateUser(user || null);
    });
  } catch (error) {
    console.error('Firebase initialization failed:', error);
    state.available = false;
    state.ready = true;
    state.error = 'Account services unavailable right now.';
    notify();
  }
}

window.AKAccount = {
  getState,
  signIn,
  signOut,
  refresh,
  recordCompletedRun,
  subscribe,
};

if (typeof window !== 'undefined') {
  init();
}
