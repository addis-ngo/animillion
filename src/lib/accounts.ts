import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  limit,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { GameState } from './gameGlobals';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email: string;
  photoURL: string;
  bestScore: number;
  bestDistance: number;
  totalRuns: number;
}

export interface EntitlementStatus {
  tier: string;
  features: string[];
}

export interface RunRecord {
  id: string;
  dayKey: string;
  distance: number;
  score: number;
  characterId: number;
  commonCount: number;
  uncommonCount: number;
  rareCount: number;
  mythicCount: number;
  legendaryCount: number;
  bestAnswer: string;
  createdAtMs: number;
}

const TIER_RANK: Record<string, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  mythic: 4,
  legendary: 5,
};
const MAX_DISPLAY_NAME = 120;
const MAX_EMAIL = 254;
const MAX_PHOTO_URL = 512;
const MAX_BEST_ANSWER = 100;
const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const DAY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

let profilePromise: Promise<UserProfile> | null = null;
let savingRun = false;

export function safeStr(val: unknown, maxLen: number): string {
  return String(val || '').trim().slice(0, maxLen);
}

export function safePhotoUrl(url: unknown): string {
  const s = safeStr(url, MAX_PHOTO_URL);
  if (!s) return '';
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'https:' ? s : '';
  } catch {
    return '';
  }
}

export function isQuotaError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error || '');
  return msg.includes('Quota exceeded') || msg.includes('RESOURCE_EXHAUSTED');
}

export function friendlyAccountError(error: unknown, fallback: string): string {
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
    return 'This domain is not authorized for Google Sign-In yet. Add it in Firebase Authentication settings.';
  }
  if (msg.includes('auth/network-request-failed') || msg.includes('the client is offline')) {
    return 'Network connection error. Please try again.';
  }
  return fallback;
}

export async function ensureProfile(user: User): Promise<UserProfile> {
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
      ownerId: String(data.ownerId || user.uid),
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

export async function loadEntitlements(uid: string): Promise<EntitlementStatus> {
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
    const msg = error instanceof Error ? error.message : String(error);
    if (!msg.includes('permission') && !msg.includes('PERMISSION_DENIED')) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    return { tier: 'free', features: [] };
  }
}

export async function loadRecentRuns(uid: string): Promise<RunRecord[]> {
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

export async function saveCompletedRun(
  user: User,
  runState: GameState,
  runnerId: number,
  lastSyncedKey: string,
): Promise<{ runSig: string; run: RunRecord; stats: { bestScore: number; bestDistance: number; totalRuns: number } } | null> {
  if (savingRun) return null;
  if (!user.emailVerified || !runState || !Array.isArray(runState.rows)) return null;
  if (runState.rows.length !== 7 || runState.deadline) return null;
  if (!ID_REGEX.test(user.uid)) return null;

  const dayKey = new Date(Number(runState.day) * 86400000).toISOString().slice(0, 10);
  if (!DAY_REGEX.test(dayKey)) return null;

  const rawDist = Math.max(0, Math.min(5600, Math.round(Number(runState.total) || 0)));
  const distance = Math.floor(rawDist / 10) * 10;
  const score = Math.round(distance / 10);
  const characterId = runnerId === 2 ? 2 : 1;

  const counts = { common: 0, uncommon: 0, rare: 0, mythic: 0, legendary: 0 };
  let bestAnswer = '';
  let bestRank = 0;

  for (const row of runState.rows) {
    const tier = row?.tier;
    if (tier && Object.prototype.hasOwnProperty.call(counts, tier)) {
      counts[tier as keyof typeof counts] += 1;
      const r = TIER_RANK[tier] || 0;
      if (r > bestRank && row.name) {
        bestRank = r;
        bestAnswer = safeStr(row.name, MAX_BEST_ANSWER);
      }
    }
  }

  const runSig = `${user.uid}:${dayKey}:${distance}:${counts.common}${counts.uncommon}${counts.rare}${counts.mythic}${counts.legendary}:${bestAnswer}`;
  if (lastSyncedKey === runSig) return null;

  savingRun = true;
  try {
    await ensureProfile(user);
    const userRef = doc(db, 'users', user.uid);
    const runId = `${dayKey}_${Date.now()}`;
    if (!ID_REGEX.test(runId) || runId.length > 128) return null;
    const runRef = doc(db, 'users', user.uid, 'runs', runId);

    const payload = {
      ownerId: user.uid,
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

    let stats;
    try {
      stats = await runTransaction(db, async (tx) => {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists()) {
          throw new Error('Profile document not ready yet.');
        }
        const cur = userSnap.data();
        const nextBestDistance = Math.max(Number(cur.bestDistance) || 0, distance);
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
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/runs/${runId}`);
    }

    return {
      runSig,
      run: { id: runId, ...payload, createdAtMs: Date.now() },
      stats,
    };
  } finally {
    savingRun = false;
  }
}
