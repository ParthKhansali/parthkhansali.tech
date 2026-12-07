"use client";

import { firebaseConfig } from "@/lib/firebaseConfig";
import {
  cleanText,
  resolveVerifiedDisplayName,
  sanitizeAvatarUrl,
  type LoungeUser,
} from "@/lib/lounge";
import { safeParseState } from "@/lib/studio/useStudioStoreHelpers";
import type { StudioPersistedState, TimerMode } from "@/types/studio";

export interface StudioCommunityStats {
  uniqueUsers: number;
  totalSessions: number;
  totalMinutes: number;
}

export interface StudioCloudProfile {
  state: StudioPersistedState;
  sessionsCount: number;
  totalFocusSeconds: number;
  shareToLeaderboard: boolean;
  updatedAtMs: number;
}

export type LeaderboardTimeframe = "weekly" | "all-time";

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  avatar: string | null;
  totalMinutes: number;
  sessionsCount: number;
  weeklyMinutes: number;
  weeklySessions: number;
  weekKey: string;
  streakDays: number;
  lastSessionMinutes: number;
  lastSubject: string;
  lastMode: TimerMode;
  updatedAtMs: number;
}

export interface FocusLeagueTier {
  label: string;
  tierKey: "seedling" | "steward" | "diver" | "flow" | "marathoner";
}

const METRICS_CACHE_KEY = "pk_studio_metrics_cache_v1";
const METRICS_TTL_MS = 5 * 60 * 1000;
const LEADERBOARD_TTL_MS = 90 * 1000;
const SHARD_IDS = ["shard_0", "shard_1", "shard_2", "shard_3"] as const;

let analyticsInitPromise: Promise<unknown | null> | null = null;
const leaderboardCache: Partial<
  Record<LeaderboardTimeframe, { fetchedAt: number; entries: LeaderboardEntry[] }>
> = {};

/** Compute UTC ISO week key ("YYYY-WNN") so weekly league resets align globally every Monday 00:00 UTC. */
export function getCurrentIsoWeekKey(date = new Date()): string {
  const utc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

/** Human countdown until the next Monday 00:00 UTC league reset. */
export function getWeekResetCountdown(now = new Date()): string {
  const day = now.getUTCDay() || 7; // Mon=1 .. Sun=7
  const nextMondayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + (8 - day),
    0,
    0,
    0
  );
  const diffHours = Math.max(1, Math.floor((nextMondayUtc - now.getTime()) / 3600000));
  const days = Math.floor(diffHours / 24);
  const hrs = diffHours % 24;
  return days > 0 ? `Resets in ${days}d ${hrs}h` : `Resets in ${hrs}h`;
}

/** Compute consecutive local study days from StudySessionLog dateKey strings. */
export function computeFocusStreakDays(logs: { dateKey: string }[]): number {
  if (!logs || logs.length === 0) return 0;
  const toLocalKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const uniqueDays = new Set(logs.map((l) => l.dateKey));
  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i += 1) {
    const key = toLocalKey(cursor);
    if (uniqueDays.has(key)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function getFocusLeagueBadge(minutes: number): FocusLeagueTier {
  if (minutes >= 1800) return { label: "Marathoner", tierKey: "marathoner" };
  if (minutes >= 900) return { label: "Flow State", tierKey: "flow" };
  if (minutes >= 300) return { label: "Deep Diver", tierKey: "diver" };
  if (minutes >= 60) return { label: "Steady", tierKey: "steward" };
  return { label: "Seedling", tierKey: "seedling" };
}

function isOnlineBrowser(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)
  );
}

/** Lazy Firebase Analytics wrapper (never blocks render or throws under privacy blockers). */
export async function trackStudioEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): Promise<void> {
  if (!isOnlineBrowser() || !firebaseConfig.measurementId) return;
  try {
    if (!analyticsInitPromise) {
      analyticsInitPromise = (async () => {
        const [{ app }, { getAnalytics, isSupported }] = await Promise.all([
          import("@/lib/firebase"),
          import("firebase/analytics"),
        ]);
        const supported = await isSupported().catch(() => false);
        return supported ? getAnalytics(app) : null;
      })();
    }
    const analytics = await analyticsInitPromise;
    if (!analytics) return;
    const { logEvent } = await import("firebase/analytics");
    logEvent(analytics as Parameters<typeof logEvent>[0], eventName, params);
  } catch {
    // Telemetry is strictly best-effort and silent under blockers.
  }
}

/** Deterministic lightweight hash of persisted JSON so unchanged states skip Firestore writes. */
export function buildSyncStateSnapshot(state: StudioPersistedState): {
  stateJson: string;
  fingerprint: string;
  sessionsCount: number;
  totalFocusSeconds: number;
} {
  // Keep logs capped cleanly in cloud doc so payloads stay tiny (< 60 KB) even after months of study
  const cappedLogs = state.logs.slice(-220);
  const compactState: StudioPersistedState = {
    ...state,
    logs: cappedLogs,
    // Keep uploaded-media IDs intact locally while never trying to sync IndexedDB binaries
    runtime: {
      ...state.runtime,
      running: false,
      startedAtMs: null,
    },
  };
  let stateJson = JSON.stringify(compactState);
  if (stateJson.length > 88000) {
    stateJson = JSON.stringify({ ...compactState, logs: state.logs.slice(-60) });
  }
  const totalFocusSeconds = Math.round(
    state.logs.reduce((acc, l) => acc + (l.durationSeconds || 0), 0)
  );
  return {
    stateJson,
    fingerprint: stateJson,
    sessionsCount: state.logs.length,
    totalFocusSeconds,
  };
}

export type StudioProfileLookup =
  | { status: "found"; profile: StudioCloudProfile }
  | { status: "missing" }
  | { status: "error" };

/** Single getDoc read on sign-in / mount for per-user cloud workspace restore. */
export async function fetchCloudStudioProfile(
  uid: string
): Promise<StudioProfileLookup> {
  if (!isOnlineBrowser() || !uid) return { status: "error" };
  try {
    const [{ db }, { doc, getDoc }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/firestore"),
    ]);
    const snap = await getDoc(doc(db, "studio_profiles", uid));
    if (!snap.exists()) return { status: "missing" };
    const data = snap.data() as {
      stateJson?: unknown;
      sessionsCount?: unknown;
      totalFocusSeconds?: unknown;
      shareToLeaderboard?: unknown;
      updatedAt?: { toMillis?: () => number };
    };
    const parsed = safeParseState(
      typeof data.stateJson === "string" ? data.stateJson : null
    );
    return {
      status: "found",
      profile: {
        state: parsed,
        sessionsCount:
          typeof data.sessionsCount === "number" ? Math.max(0, data.sessionsCount) : 0,
        totalFocusSeconds:
          typeof data.totalFocusSeconds === "number"
            ? Math.max(0, data.totalFocusSeconds)
            : 0,
        shareToLeaderboard:
          typeof data.shareToLeaderboard === "boolean"
            ? data.shareToLeaderboard
            : true,
        updatedAtMs: data.updatedAt?.toMillis?.() ?? 0,
      },
    };
  } catch (err) {
    console.warn("Studio profile fetch skipped:", err);
    return { status: "error" };
  }
}

/** Write compact user state to `studio_profiles/{uid}` ONLY on meaningful events or long debounce. */
export async function saveCloudStudioProfile(
  uid: string,
  state: StudioPersistedState,
  shareToLeaderboard: boolean
): Promise<boolean> {
  if (!isOnlineBrowser() || !uid) return false;
  try {
    const { stateJson, sessionsCount, totalFocusSeconds } =
      buildSyncStateSnapshot(state);
    const [{ db }, { doc, serverTimestamp, setDoc }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/firestore"),
    ]);
    await setDoc(doc(db, "studio_profiles", uid), {
      uid,
      stateJson,
      sessionsCount,
      totalFocusSeconds,
      shareToLeaderboard: Boolean(shareToLeaderboard),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn("Studio cloud save failed:", err);
    return false;
  }
}

/** Cached 4-shard community summary (max 4 Firestore reads per 5 minutes). */
export async function fetchStudioCommunityStats(
  forceRefresh = false
): Promise<StudioCommunityStats> {
  const empty: StudioCommunityStats = {
    uniqueUsers: 0,
    totalSessions: 0,
    totalMinutes: 0,
  };
  if (!isOnlineBrowser()) return empty;

  if (!forceRefresh) {
    try {
      const cachedRaw = sessionStorage.getItem(METRICS_CACHE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as {
          at: number;
          stats: StudioCommunityStats;
        };
        if (Date.now() - parsed.at < METRICS_TTL_MS && parsed.stats) {
          return parsed.stats;
        }
      }
    } catch {}
  }

  try {
    const [{ db }, { doc, getDoc }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/firestore"),
    ]);
    const snaps = await Promise.allSettled(
      SHARD_IDS.map((id) => getDoc(doc(db, "studio_metrics", id)))
    );
    const total = snaps.reduce<StudioCommunityStats>((acc, item) => {
      if (item.status !== "fulfilled" || !item.value.exists()) return acc;
      const d = item.value.data() as Partial<StudioCommunityStats>;
      return {
        uniqueUsers: acc.uniqueUsers + (Number(d.uniqueUsers) || 0),
        totalSessions: acc.totalSessions + (Number(d.totalSessions) || 0),
        totalMinutes: acc.totalMinutes + (Number(d.totalMinutes) || 0),
      };
    }, empty);

    try {
      sessionStorage.setItem(
        METRICS_CACHE_KEY,
        JSON.stringify({ at: Date.now(), stats: total })
      );
    } catch {}
    return total;
  } catch {
    return empty;
  }
}

/**
 * Safely increment sharded community counter inside a Firestore transaction so
 * concurrent completions never violate strict +1 rule constraints.
 */
export async function incrementStudioCommunityMetrics({
  uid,
  isNewRegisteredUser,
  completedMinutes,
}: {
  uid: string;
  isNewRegisteredUser: boolean;
  completedMinutes: number;
}): Promise<void> {
  if (!isOnlineBrowser() || !uid) return;
  const userFlagKey = `pk_studio_counted_uid_${uid}`;
  let alreadyCountedUser = false;
  try {
    alreadyCountedUser = localStorage.getItem(userFlagKey) === "1";
  } catch {}

  const addUser = isNewRegisteredUser && !alreadyCountedUser ? 1 : 0;
  const addMinutes = Math.max(0, Math.min(1440, Math.round(completedMinutes)));
  const addSession = addMinutes >= 1 ? 1 : 0;

  if (addUser === 0 && addSession === 0) return;

  try {
    const shardId = SHARD_IDS[Math.floor(Math.random() * SHARD_IDS.length)]!;
    const [{ db }, { doc, runTransaction, serverTimestamp }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/firestore"),
    ]);
    const ref = doc(db, "studio_metrics", shardId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const curr = snap.exists()
        ? (snap.data() as Partial<StudioCommunityStats>)
        : {};
      tx.set(ref, {
        uniqueUsers: (Number(curr.uniqueUsers) || 0) + addUser,
        totalSessions: (Number(curr.totalSessions) || 0) + addSession,
        totalMinutes: (Number(curr.totalMinutes) || 0) + addMinutes,
        updatedAt: serverTimestamp(),
      });
    });

    if (addUser === 1) {
      try {
        localStorage.setItem(userFlagKey, "1");
      } catch {}
    }
    try {
      sessionStorage.removeItem(METRICS_CACHE_KEY);
    } catch {}
  } catch (err) {
    console.warn("Studio metrics increment skipped:", err);
  }
}

function sanitizeSafeLabel(raw: string, fallback: string, max: number): string {
  const cleaned = cleanText(raw, max).replace(/https?:\/\/|www\./gi, "");
  return cleaned.trim().length > 0 ? cleaned.trim() : fallback;
}

/** Post or accumulate a completed session onto `studio_leaderboard/{uid}`. */
export async function postLeaderboardSession({
  user,
  sessionMinutes,
  subject,
  mode,
  fallbackTotalMinutes,
  fallbackSessionsCount,
  streakDays = 1,
}: {
  user: LoungeUser;
  sessionMinutes: number;
  subject: string;
  mode: TimerMode;
  fallbackTotalMinutes: number;
  fallbackSessionsCount: number;
  streakDays?: number;
}): Promise<boolean> {
  if (!isOnlineBrowser() || !user?.uid) return false;
  const clampedMins = Math.max(1, Math.min(1440, Math.round(sessionMinutes)));
  const safeName = resolveVerifiedDisplayName(user, "Student");
  const safeSubject = sanitizeSafeLabel(subject, "Focused Study", 60);
  const validAvatar = sanitizeAvatarUrl(user.photoURL) ?? null;
  const currentWeekKey = getCurrentIsoWeekKey();
  const safeStreak = Math.max(0, Math.min(3650, Math.round(streakDays)));

  try {
    const [{ db }, { doc, runTransaction, serverTimestamp }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/firestore"),
    ]);
    const ref = doc(db, "studio_leaderboard", user.uid);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const curr = snap.exists()
        ? (snap.data() as {
            totalMinutes?: number;
            sessionsCount?: number;
            weeklyMinutes?: number;
            weeklySessions?: number;
            weekKey?: string;
          })
        : null;
      const prevTotal = Number(curr?.totalMinutes) || 0;
      const prevCount = Number(curr?.sessionsCount) || 0;
      const sameWeek = curr?.weekKey === currentWeekKey;
      const prevWeeklyMins = sameWeek ? Number(curr?.weeklyMinutes) || 0 : 0;
      const prevWeeklySess = sameWeek ? Number(curr?.weeklySessions) || 0 : 0;

      const nextTotal = snap.exists()
        ? Math.min(prevTotal + 1440, Math.max(prevTotal + clampedMins, Math.round(fallbackTotalMinutes)))
        : Math.min(1440, Math.max(clampedMins, Math.round(fallbackTotalMinutes)));

      const nextCount = snap.exists()
        ? Math.min(prevCount + 5, Math.max(prevCount + 1, Math.round(fallbackSessionsCount)))
        : Math.min(5, Math.max(1, Math.round(fallbackSessionsCount)));

      const nextWeeklyMins = Math.min(prevWeeklyMins + 1440, prevWeeklyMins + clampedMins);
      const nextWeeklySess = Math.min(prevWeeklySess + 5, prevWeeklySess + 1);

      tx.set(ref, {
        uid: user.uid,
        displayName: safeName,
        avatar: validAvatar,
        totalMinutes: nextTotal,
        sessionsCount: nextCount,
        weeklyMinutes: nextWeeklyMins,
        weeklySessions: nextWeeklySess,
        weekKey: currentWeekKey,
        streakDays: safeStreak,
        lastSessionMinutes: clampedMins,
        lastSubject: safeSubject,
        lastMode: mode,
        updatedAt: serverTimestamp(),
      });
    });

    delete leaderboardCache.weekly;
    delete leaderboardCache["all-time"];
    return true;
  } catch (err) {
    console.warn("Leaderboard post failed:", err);
    return false;
  }
}

/** Read top 25 participants for the selected timeframe (unlocked only for signed-in users). */
export async function fetchLeaderboardEntries(
  forceRefresh = false,
  limitCount = 25,
  timeframe: LeaderboardTimeframe = "weekly"
): Promise<LeaderboardEntry[]> {
  if (!isOnlineBrowser()) return [];
  const boundedLimit = Math.max(1, Math.min(30, limitCount));
  const cached = leaderboardCache[timeframe];
  if (
    !forceRefresh &&
    cached &&
    Date.now() - cached.fetchedAt < LEADERBOARD_TTL_MS
  ) {
    return cached.entries;
  }

  try {
    const [{ db }, { collection, getDocs, limit, orderBy, query }] =
      await Promise.all([
        import("@/lib/firebase"),
        import("firebase/firestore"),
      ]);
    const orderField = timeframe === "weekly" ? "weeklyMinutes" : "totalMinutes";
    const q = query(
      collection(db, "studio_leaderboard"),
      orderBy(orderField, "desc"),
      limit(boundedLimit)
    );
    const snap = await getDocs(q);
    const currentWeekKey = getCurrentIsoWeekKey();
    const entries: LeaderboardEntry[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data() as {
        uid?: string;
        displayName?: string;
        avatar?: string | null;
        totalMinutes?: number;
        sessionsCount?: number;
        weeklyMinutes?: number;
        weeklySessions?: number;
        weekKey?: string;
        streakDays?: number;
        lastSessionMinutes?: number;
        lastSubject?: string;
        lastMode?: TimerMode;
        updatedAt?: { toMillis?: () => number };
      };
      const entryWeekKey = typeof d.weekKey === "string" ? d.weekKey : currentWeekKey;
      const activeWeeklyMins = entryWeekKey === currentWeekKey ? Number(d.weeklyMinutes) || 0 : 0;
      const activeWeeklySess = entryWeekKey === currentWeekKey ? Number(d.weeklySessions) || 0 : 0;
      if (timeframe === "weekly" && entryWeekKey !== currentWeekKey) {
        return;
      }
      entries.push({
        uid: d.uid || docSnap.id,
        displayName: cleanText(d.displayName, 40) || "Student",
        avatar: sanitizeAvatarUrl(d.avatar) ?? null,
        totalMinutes: Number(d.totalMinutes) || 0,
        sessionsCount: Number(d.sessionsCount) || 0,
        weeklyMinutes: activeWeeklyMins,
        weeklySessions: activeWeeklySess,
        weekKey: entryWeekKey,
        streakDays: Number(d.streakDays) || 0,
        lastSessionMinutes: Number(d.lastSessionMinutes) || 0,
        lastSubject: d.lastSubject || "Focused Study",
        lastMode: d.lastMode || "pomodoro",
        updatedAtMs: d.updatedAt?.toMillis?.() ?? 0,
      });
    });
    leaderboardCache[timeframe] = { fetchedAt: Date.now(), entries };
    return entries;
  } catch (err) {
    console.warn("Leaderboard query skipped:", err);
    return [];
  }
}

/** Let a signed-in user remove their row from the public leaderboard anytime. */
export async function removeLeaderboardEntry(uid: string): Promise<void> {
  if (!isOnlineBrowser() || !uid) return;
  try {
    const [{ db }, { deleteDoc, doc }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/firestore"),
    ]);
    await deleteDoc(doc(db, "studio_leaderboard", uid));
    delete leaderboardCache.weekly;
    delete leaderboardCache["all-time"];
  } catch (err) {
    console.warn("Could not remove leaderboard entry:", err);
  }
}
