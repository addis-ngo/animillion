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
import { billing, type EntitlementStatus } from './premium';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email: string;
  photoURL: string;
  bestScore: number;
  bestDistance: number;
  totalRuns: number;
  currentStreak: number;
  bestStreak: number;
  lastDailyKey: string;
}

export type { EntitlementStatus } from './premium';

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

export function dayKeyFromDay(day: number): string {
  return new Date(Number(day) * 86400000).toISOString().slice(0, 10);
}

export function prevDayKey(dayKey: string): string {
  const ms = Date.parse(`${dayKey}T00:00:00Z`);
  if (!Number.isFinite(ms)) return '';
  return new Date(ms - 86400000).toISOString().slice(0, 10);
}

export function computeActiveStreak(currentStreak: number, lastDailyKey: string, todayKey = dayKeyFromDay(Math.floor((Date.now() - 18000000) / 86400000))): number {
  if (!currentStreak || !lastDailyKey) return 0;
  if (lastDailyKey === todayKey || lastDailyKey === prevDayKey(todayKey)) return currentStreak;
  return 0;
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
        currentStreak: 0,
        bestStreak: 0,
        lastDailyKey: '',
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
        currentStreak: 0,
        bestStreak: 0,
        lastDailyKey: '',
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
      currentStreak: Number(data.currentStreak) || 0,
      bestStreak: Number(data.bestStreak) || 0,
      lastDailyKey: typeof data.lastDailyKey === 'string' && DAY_REGEX.test(data.lastDailyKey) ? data.lastDailyKey : '',
    };
  })().finally(() => {
    profilePromise = null;
  });
  return profilePromise;
}

export async function loadEntitlements(user: User): Promise<EntitlementStatus> {
  const status = await billing<EntitlementStatus>(user, 'status');
  if (!Array.isArray(status.features)) throw new Error('The account service is unavailable. Please try again.');
  return status;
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
    // Show at most one entry per EST day so Recent Runs strictly reflects daily runs.
    const seenDays = new Set<string>();
    const dailyOnly: RunRecord[] = [];
    for (const item of items) {
      if (!item.dayKey || seenDays.has(item.dayKey)) continue;
      seenDays.add(item.dayKey);
      dailyOnly.push(item);
      if (dailyOnly.length >= 10) break;
    }
    return dailyOnly;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCompletedRun(
  user: User,
  runState: GameState,
  runnerId: number,
  lastSyncedKey: string,
  isUnlimited = false,
): Promise<{
  runSig: string;
  run: RunRecord | null;
  stats: Partial<Pick<UserProfile, 'bestScore' | 'bestDistance' | 'totalRuns' | 'currentStreak' | 'bestStreak' | 'lastDailyKey'>>;
} | null> {
  if (savingRun) return null;
  if (!user.emailVerified || !runState || !Array.isArray(runState.rows)) return null;
  if (runState.rows.length !== 7 || runState.deadline) return null;
  if (!ID_REGEX.test(user.uid)) return null;

  const rawDist = Math.max(0, Math.min(7000, Math.round(Number(runState.total) || 0)));
  const distance = Math.floor(rawDist / 10) * 10;
  const score = Math.round(distance / 10);

  // Unlimited runs only update best score/distance; they never appear in Recent Runs or affect streaks.
  if (isUnlimited || Boolean(runState.roundId)) {
    const runSig = `${user.uid}:unlimited:${runState.roundId || distance}`;
    if (lastSyncedKey === runSig) return null;
    savingRun = true;
    try {
      await ensureProfile(user);
      const userRef = doc(db, 'users', user.uid);
      let updatedBest: { bestScore: number; bestDistance: number } | null = null;
      try {
        updatedBest = await runTransaction(db, async (tx) => {
          const userSnap = await tx.get(userRef);
          if (!userSnap.exists()) return null;
          const cur = userSnap.data();
          const curBestDist = Number(cur.bestDistance) || 0;
          if (distance <= curBestDist) return null;
          tx.update(userRef, {
            bestScore: score,
            bestDistance: distance,
            updatedAt: serverTimestamp(),
          });
          return { bestScore: score, bestDistance: distance };
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
      if (!updatedBest) return null;
      return { runSig, run: null, stats: updatedBest };
    } finally {
      savingRun = false;
    }
  }

  const dayKey = dayKeyFromDay(Number(runState.day));
  if (!DAY_REGEX.test(dayKey)) return null;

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

  const runSig = `${user.uid}:daily:${dayKey}`;
  if (lastSyncedKey === runSig) return null;

  savingRun = true;
  try {
    await ensureProfile(user);
    const userRef = doc(db, 'users', user.uid);
    const runId = `daily_${dayKey}`;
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

    let stats: {
      bestScore: number;
      bestDistance: number;
      totalRuns: number;
      currentStreak: number;
      bestStreak: number;
      lastDailyKey: string;
    } | null;
    try {
      stats = await runTransaction(db, async (tx) => {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists()) {
          throw new Error('Profile document not ready yet.');
        }
        const existingRunSnap = await tx.get(runRef);
        if (existingRunSnap.exists()) return null;

        const cur = userSnap.data();
        const nextBestDistance = Math.max(Number(cur.bestDistance) || 0, distance);
        const nextBestScore = Math.round(nextBestDistance / 10);
        const nextTotalRuns = (Number(cur.totalRuns) || 0) + 1;

        const curLastKey = typeof cur.lastDailyKey === 'string' && DAY_REGEX.test(cur.lastDailyKey) ? cur.lastDailyKey : '';
        const curStreak = Number(cur.currentStreak) || 0;
        const curBestStreak = Number(cur.bestStreak) || 0;
        let nextStreak = curStreak;
        if (curLastKey !== dayKey) {
          nextStreak = curLastKey === prevDayKey(dayKey) ? curStreak + 1 : 1;
        }
        const nextBestStreak = Math.max(curBestStreak, nextStreak);
        const nextLastDailyKey = curLastKey > dayKey ? curLastKey : dayKey;

        tx.set(runRef, {
          ...payload,
          createdAt: serverTimestamp(),
        });
        tx.update(userRef, {
          bestScore: nextBestScore,
          bestDistance: nextBestDistance,
          totalRuns: nextTotalRuns,
          currentStreak: nextStreak,
          bestStreak: nextBestStreak,
          lastDailyKey: nextLastDailyKey,
          updatedAt: serverTimestamp(),
        });
        return {
          bestScore: nextBestScore,
          bestDistance: nextBestDistance,
          totalRuns: nextTotalRuns,
          currentStreak: nextStreak,
          bestStreak: nextBestStreak,
          lastDailyKey: nextLastDailyKey,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/runs/${runId}`);
    }

    if (!stats) {
      return { runSig, run: null, stats: {} };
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
