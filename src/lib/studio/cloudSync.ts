"use client";

import { firebaseConfig } from "@/lib/firebaseConfig";
import {
  cleanText,
  HOST_EMAIL,
  isReservedDisplayName,
  resolveVerifiedDisplayName,
  sanitizeAvatarUrl,
  type LoungeUser,
} from "@/lib/lounge";
import {
  DEFAULT_HYDRATION_STATE,
  foldExcessHydrationLogs,
  isWaterSpiritId,
} from "@/lib/studio/hydration";
import {
  foldExcessLogsIntoArchive,
  mergeStudioStates,
  safeParseState,
} from "@/lib/studio/useStudioStoreHelpers";
import type {
  CosmeticThemeId,
  StudioPersistedState,
  StudySessionLog,
  TimerMode,
  WaterSpiritId,
} from "@/types/studio";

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
  revision: number;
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
  dailyDateKey: string;
  dailyMinutes: number;
  dailySessions: number;
  streakDays: number;
  lastSessionDocId: string;
  lastSessionMinutes: number;
  lastSubject: string;
  lastMode: TimerMode;
  updatedAtMs: number;
  activeSpiritId?: WaterSpiritId;
  avatarFrameId?: CosmeticThemeId;
  bannerId?: CosmeticThemeId;
  profileEffectId?: CosmeticThemeId;
  spiritLevel?: number;
  unlockedSpiritCount?: number;
  hydrationStreakDays?: number;
}

export interface FocusLeagueTier {
  label: string;
  tierKey: "seedling" | "steward" | "diver" | "flow" | "marathoner";
}

const METRICS_CACHE_KEY = "pk_studio_metrics_cache_v2";
const METRICS_TTL_MS = 15 * 60 * 1000;
const LEADERBOARD_TTL_MS = 90 * 1000;
const QUOTA_BACKOFF_MS = 30 * 60 * 1000;
const MAX_PROFILE_WRITE_JSON_BYTES = 92_000;
const SHARD_IDS = ["shard_0", "shard_1", "shard_2", "shard_3"] as const;

let analyticsInitPromise: Promise<unknown | null> | null = null;
let quotaPausedUntilMs = 0;

const leaderboardCache: Partial<
  Record<LeaderboardTimeframe, { fetchedAt: number; entries: LeaderboardEntry[] }>
> = {};

function isQuotaPaused(): boolean {
  return Date.now() < quotaPausedUntilMs;
}

function noteQuotaError(err: unknown): void {
  const code = (err as { code?: string })?.code || "";
  if (code === "resource-exhausted") {
    quotaPausedUntilMs = Date.now() + QUOTA_BACKOFF_MS;
  }
}

export function getQuotaPauseRemainingMinutes(): number {
  const rem = quotaPausedUntilMs - Date.now();
  return rem > 0 ? Math.ceil(rem / 60000) : 0;
}

/** Deterministic UTC ISO week key ("YYYY-WNN") so weekly league resets align globally every Monday 00:00 UTC. */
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

export function getTodayUtcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/** Human countdown until the next Monday 00:00 UTC league reset. */
export function getWeekResetCountdown(now = new Date()): string {
  const day = now.getUTCDay() || 7;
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

/** Compute consecutive local study days across recent logs + folded daily archive. */
export function computeFocusStreakDays(
  logs: { dateKey: string }[],
  dailyArchive?: Record<string, { seconds: number; sessions: number }>
): number {
  const uniqueDays = new Set<string>();
  for (const l of logs ?? []) {
    if (l?.dateKey) uniqueDays.add(l.dateKey);
  }
  if (dailyArchive) {
    for (const [k, v] of Object.entries(dailyArchive)) {
      if (v && v.seconds > 0) uniqueDays.add(k);
    }
  }
  if (uniqueDays.size === 0) return 0;

  const toLocalKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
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

/** Sanitize or normalize an alphanumeric session ID safe for Firestore document keys. */
export function normalizeSessionId(rawId: string): string {
  const cleaned = rawId.replace(/[^A-Za-z0-9_-]/g, "");
  if (cleaned.length >= 8 && cleaned.length <= 64) return cleaned;
  return `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`.slice(0, 64);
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

/**
 * Deterministic lightweight hash & compact snapshot for Firestore sync.
 * Folds excess logs beyond 400 (or byte threshold) into `dailyArchive` so
 * older study heatmaps and totals are never silently discarded.
 */
export function buildSyncStateSnapshot(state: StudioPersistedState): {
  stateJson: string;
  fingerprint: string;
  sessionsCount: number;
  totalFocusSeconds: number;
} {
  let keepCount = 420;
  let folded = foldExcessLogsIntoArchive(state.logs, state.dailyArchive, keepCount);
  let hydrationFolded = foldExcessHydrationLogs(
    (state.hydration ?? DEFAULT_HYDRATION_STATE).logs,
    state.hydration?.dailyArchiveMl,
    180
  );
  const buildJson = (kept: StudySessionLog[], archive: StudioPersistedState["dailyArchive"]) => {
    const cleanTimers: StudioPersistedState["timers"] = {};
    for (const [id, t] of Object.entries(state.timers ?? {})) {
      cleanTimers[id] = {
        ...t,
        runtime: {
          ...t.runtime,
          running: false,
          startedAtMs: null,
        },
      };
    }
    return JSON.stringify({
      ...state,
      logs: kept,
      dailyArchive: archive,
      hydration: {
        ...(state.hydration ?? DEFAULT_HYDRATION_STATE),
        logs: hydrationFolded.logs,
        dailyArchiveMl: hydrationFolded.dailyArchiveMl,
        // Normalize volatile per-minute counter so idle study ticks never cause extra Firestore writes.
        focusSecondsSinceLastSip: 0,
        lastReminderAtMs: null,
      },
      timers: cleanTimers,
      runtime: {
        ...state.runtime,
        running: false,
        startedAtMs: null,
      },
    });
  };

  let stateJson = buildJson(folded.logs, folded.dailyArchive);
  while (stateJson.length > MAX_PROFILE_WRITE_JSON_BYTES && keepCount > 60) {
    keepCount = Math.floor(keepCount / 2);
    folded = foldExcessLogsIntoArchive(state.logs, state.dailyArchive, keepCount);
    hydrationFolded = foldExcessHydrationLogs(
      hydrationFolded.logs,
      hydrationFolded.dailyArchiveMl,
      Math.max(40, Math.floor(hydrationFolded.logs.length / 2))
    );
    stateJson = buildJson(folded.logs, folded.dailyArchive);
  }

  const archivedSeconds = Object.values(folded.dailyArchive).reduce(
    (acc, item) => acc + (item?.seconds || 0),
    0
  );
  const archivedSessions = Object.values(folded.dailyArchive).reduce(
    (acc, item) => acc + (item?.sessions || 0),
    0
  );
  const recentSeconds = folded.logs.reduce(
    (acc, l) => acc + (l.durationSeconds || 0),
    0
  );

  return {
    stateJson,
    fingerprint: stateJson,
    sessionsCount: archivedSessions + folded.logs.length,
    totalFocusSeconds: Math.round(archivedSeconds + recentSeconds),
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
  if (!isOnlineBrowser() || !uid || isQuotaPaused()) return { status: "error" };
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
      revision?: unknown;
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
            : false,
        revision:
          typeof data.revision === "number" && data.revision >= 1
            ? Math.floor(data.revision)
            : 1,
        updatedAtMs: data.updatedAt?.toMillis?.() ?? 0,
      },
    };
  } catch (err) {
    noteQuotaError(err);
    console.warn("Studio profile fetch skipped:", err);
    return { status: "error" };
  }
}

export interface SaveCloudProfileResult {
  ok: boolean;
  revision?: number;
  mergedState?: StudioPersistedState;
  rateLimited?: boolean;
  error?: string;
}

/**
 * Transactional optimistic-concurrency save to `studio_profiles/{uid}`.
 * Merges remote state automatically if another device wrote a higher revision first,
 * preventing last-write-wins log or task loss.
 */
export async function saveCloudStudioProfile({
  uid,
  state,
  shareToLeaderboard,
  expectedRevision,
}: {
  uid: string;
  state: StudioPersistedState;
  shareToLeaderboard: boolean;
  expectedRevision: number | null;
}): Promise<SaveCloudProfileResult> {
  if (!isOnlineBrowser() || !uid) {
    return { ok: false, error: "Offline browser context." };
  }
  if (isQuotaPaused()) {
    return { ok: false, error: "Database quota cooldown active (using local backup)." };
  }
  try {
    const [{ db }, { doc, runTransaction, serverTimestamp }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/firestore"),
    ]);
    const ref = doc(db, "studio_profiles", uid);

    let committedRevision = 1;
    let finalMergedState = state;

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      let nextRevision = 1;
      let merged = state;

      if (snap.exists()) {
        const remote = snap.data() as {
          stateJson?: unknown;
          revision?: unknown;
        };
        const remoteRevision =
          typeof remote.revision === "number" && remote.revision >= 1
            ? Math.floor(remote.revision)
            : 0;
        if (expectedRevision === null || remoteRevision > expectedRevision) {
          const remoteState = safeParseState(
            typeof remote.stateJson === "string" ? remote.stateJson : null
          );
          merged = mergeStudioStates(remoteState, state);
        }
        nextRevision = remoteRevision + 1;
      }

      finalMergedState = merged;
      committedRevision = nextRevision;

      const { stateJson, sessionsCount, totalFocusSeconds } =
        buildSyncStateSnapshot(merged);

      tx.set(ref, {
        uid,
        stateJson,
        sessionsCount,
        totalFocusSeconds,
        shareToLeaderboard: Boolean(shareToLeaderboard),
        revision: nextRevision,
        updatedAt: serverTimestamp(),
      });
    });

    return {
      ok: true,
      revision: committedRevision,
      mergedState: finalMergedState,
    };
  } catch (err) {
    noteQuotaError(err);
    const code = (err as { code?: string })?.code || "";
    if (code === "permission-denied" || code === "failed-precondition") {
      return { ok: false, rateLimited: true, error: "Sync cooldown active." };
    }
    console.warn("Studio cloud save failed:", err);
    return { ok: false, error: "Cloud save failed." };
  }
}

/**
 * Shared cross-tab localStorage cache (15-min TTL) over the 4 aggregate shards
 * so unauthenticated guests read at most 4 docs per 15 minutes across tabs.
 */
export async function fetchStudioCommunityStats(
  forceRefresh = false
): Promise<StudioCommunityStats> {
  const empty: StudioCommunityStats = {
    uniqueUsers: 0,
    totalSessions: 0,
    totalMinutes: 0,
  };
  if (!isOnlineBrowser()) return empty;

  let cachedStats: StudioCommunityStats | null = null;
  try {
    const cachedRaw = localStorage.getItem(METRICS_CACHE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw) as {
        at?: number;
        stats?: StudioCommunityStats;
      };
      if (parsed.stats) {
        cachedStats = parsed.stats;
        if (!forceRefresh && typeof parsed.at === "number" && Date.now() - parsed.at < METRICS_TTL_MS) {
          return parsed.stats;
        }
      }
    }
  } catch {}

  if (isQuotaPaused()) {
    return cachedStats ?? empty;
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
      localStorage.setItem(
        METRICS_CACHE_KEY,
        JSON.stringify({ at: Date.now(), stats: total })
      );
    } catch {}
    return total;
  } catch (err) {
    noteQuotaError(err);
    return cachedStats ?? empty;
  }
}

/**
 * Persistently deduplicated registration helper: creates `studio_registrations/{uid}`
 * and increments `uniqueUsers` on one shard inside an atomic transaction.
 */
export async function ensureRegisteredLearnerMetric(uid: string): Promise<void> {
  if (!isOnlineBrowser() || !uid || isQuotaPaused()) return;
  try {
    const [{ db }, { doc, getDoc, runTransaction, serverTimestamp }] =
      await Promise.all([
        import("@/lib/firebase"),
        import("firebase/firestore"),
      ]);
    const regRef = doc(db, "studio_registrations", uid);
    const existingReg = await getDoc(regRef);
    if (existingReg.exists()) return;

    const shardId = SHARD_IDS[Math.floor(Math.random() * SHARD_IDS.length)]!;
    const shardRef = doc(db, "studio_metrics", shardId);

    await runTransaction(db, async (tx) => {
      const [regSnap, shardSnap] = await Promise.all([
        tx.get(regRef),
        tx.get(shardRef),
      ]);
      if (regSnap.exists()) return;

      const curr = shardSnap.exists()
        ? (shardSnap.data() as Partial<StudioCommunityStats>)
        : {};
      const stamp = serverTimestamp();

      tx.set(regRef, {
        uid,
        shardId,
        createdAt: stamp,
      });

      tx.set(shardRef, {
        uniqueUsers: (Number(curr.uniqueUsers) || 0) + 1,
        totalSessions: Number(curr.totalSessions) || 0,
        totalMinutes: Number(curr.totalMinutes) || 0,
        lastEventKind: "registration",
        lastEventUid: uid,
        lastSessionDocId: null,
        updatedAt: stamp,
      });
    });

    try {
      localStorage.removeItem(METRICS_CACHE_KEY);
    } catch {}
  } catch (err) {
    noteQuotaError(err);
    console.warn("Registration metric check skipped:", err);
  }
}

function sanitizeSafeLabel(raw: string, fallback: string, max: number): string {
  const cleaned = cleanText(raw, max).replace(/https?:\/\/|www\./gi, "");
  return cleaned.trim().length > 0 ? cleaned.trim() : fallback;
}

export const MAX_SESSION_LOOKBACK_MS = 30 * 86400_000;

/** Pick newest study log (>= 60s), preferring sessions within the verified 30-day Firestore window. */
export function findLatestPostableStudyLog(logs: StudySessionLog[]): StudySessionLog | null {
  const cutoffMs = Date.now() - (MAX_SESSION_LOOKBACK_MS - 300_000);
  const reversed = [...(logs ?? [])].reverse();
  const recent = reversed.find(
    (l) => l && l.durationSeconds >= 60 && (l.endedAt || 0) >= cutoffMs
  );
  if (recent) return recent;
  return reversed.find((l) => l && l.durationSeconds >= 60) ?? null;
}

export interface RecordSessionResult {
  ok: boolean;
  duplicate?: boolean;
  leaderboardUpdated?: boolean;
  weekKey?: string;
  code?: string;
  error?: string;
}

/**
 * Atomically record one verified study session across:
 * 1) `studio_sessions/{uid}_{sessionId}` (database-enforced idempotency + timestamp validation)
 * 2) `studio_metrics/{shardId}` (`lastEventKind: "session"` bound to sessionDocId)
 * 3) `studio_leaderboard/{uid}` (ONLY when user opted in via `shareToLeaderboard === true`)
 */
export interface LeaderboardCosmeticPayload {
  activeSpiritId?: WaterSpiritId;
  avatarFrameId?: CosmeticThemeId;
  bannerId?: CosmeticThemeId;
  profileEffectId?: CosmeticThemeId;
  spiritLevel?: number;
  unlockedSpiritCount?: number;
  hydrationStreakDays?: number;
}

function normalizeCosmeticPayload(raw?: LeaderboardCosmeticPayload): LeaderboardCosmeticPayload {
  if (!raw) return {};
  const out: LeaderboardCosmeticPayload = {};
  if (raw.activeSpiritId && isWaterSpiritId(raw.activeSpiritId)) {
    out.activeSpiritId = raw.activeSpiritId;
  }
  const pickCosmetic = (val: unknown): CosmeticThemeId | undefined =>
    val === "none" || isWaterSpiritId(val) ? val : undefined;
  const frame = pickCosmetic(raw.avatarFrameId);
  if (frame) out.avatarFrameId = frame;
  const banner = pickCosmetic(raw.bannerId);
  if (banner) out.bannerId = banner;
  const effect = pickCosmetic(raw.profileEffectId);
  if (effect) out.profileEffectId = effect;
  if (typeof raw.spiritLevel === "number" && Number.isFinite(raw.spiritLevel)) {
    out.spiritLevel = Math.max(1, Math.min(99, Math.round(raw.spiritLevel)));
  }
  if (typeof raw.unlockedSpiritCount === "number" && Number.isFinite(raw.unlockedSpiritCount)) {
    out.unlockedSpiritCount = Math.max(1, Math.min(8, Math.round(raw.unlockedSpiritCount)));
  }
  if (typeof raw.hydrationStreakDays === "number" && Number.isFinite(raw.hydrationStreakDays)) {
    out.hydrationStreakDays = Math.max(0, Math.min(3650, Math.round(raw.hydrationStreakDays)));
  }
  return out;
}

const RULE_SAFE_AVATAR_RE = /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\/.+$/;
const URL_IN_TEXT_RE = /(?:https?:\/\/|www\.)/i;

function toRuleSafeAvatar(raw: unknown): string | null {
  const cleaned = sanitizeAvatarUrl(raw);
  if (!cleaned) return null;
  const normalized = cleaned.replace(
    /^https:\/\/([^/]+)/i,
    (_, host: string) => `https://${host.toLowerCase()}`
  );
  if (normalized.length > 512) return null;
  return RULE_SAFE_AVATAR_RE.test(normalized) ? normalized : null;
}

interface LeaderboardIdentityFlags {
  isHost: boolean;
  emailVer: boolean;
  tokNameLen: number;
  nameMatch: boolean;
  reserved: boolean;
  avatarOk: boolean;
}

type LeaderboardIdentityResult =
  | {
      ok: true;
      safeName: string;
      validAvatar: string | null;
      flags: LeaderboardIdentityFlags;
    }
  | {
      ok: false;
      code: string;
      error: string;
    };

async function resolveRuleSafeLeaderboardIdentity(
  user: LoungeUser,
  enforceNameRules: boolean
): Promise<LeaderboardIdentityResult> {
  const { auth } = await import("@/lib/firebase");
  const authUser = auth.currentUser;
  if (!authUser) {
    return {
      ok: false,
      code: "auth-missing",
      error: "Auth session expired. Sign out and sign back in with Google.",
    };
  }
  if (authUser.uid !== user.uid) {
    return {
      ok: false,
      code: "auth-mismatch",
      error: "Signed-in Google account changed. Refresh or sign in again.",
    };
  }

  const tokenResult = await authUser.getIdTokenResult().catch(() => null);
  const claims = (tokenResult?.claims ?? {}) as Record<string, unknown>;
  const tokenName = typeof claims.name === "string" ? claims.name : "";
  const tokenEmail = typeof claims.email === "string" ? claims.email : "";
  const emailVer = claims.email_verified === true;
  const isHost = tokenEmail === HOST_EMAIL && emailVer;
  const hasBoundedTokenName = tokenName.length >= 1 && tokenName.length <= 40;
  const reserved = isReservedDisplayName(hasBoundedTokenName ? tokenName : user.displayName);

  let safeName = hasBoundedTokenName
    ? tokenName
    : resolveVerifiedDisplayName(
        {
          ...user,
          email: tokenEmail || user.email,
        },
        "Student"
      );
  if (!safeName || safeName.length > 40) {
    safeName = resolveVerifiedDisplayName(user, "Student");
  }

  const validAvatar = toRuleSafeAvatar(authUser.photoURL ?? user.photoURL);
  const flags: LeaderboardIdentityFlags = {
    isHost,
    emailVer,
    tokNameLen: tokenName.length,
    nameMatch: !hasBoundedTokenName || safeName === tokenName,
    reserved,
    avatarOk: validAvatar !== null,
  };

  if (enforceNameRules) {
    if (URL_IN_TEXT_RE.test(safeName)) {
      return {
        ok: false,
        code: "name-has-url",
        error: "Your Google display name contains a URL, which leaderboard rules block.",
      };
    }
    if (reserved && !isHost) {
      return {
        ok: false,
        code: "reserved-name",
        error:
          tokenEmail.toLowerCase() === HOST_EMAIL
            ? "Your host email is not marked verified in the current sign-in token. Sign out and sign back in with Google."
            : `Your Google account display name matches a reserved host name, and leaderboard rules only allow it from the verified host email (${HOST_EMAIL}). Sign in with that account or update your Google display name.`,
      };
    }
  }

  return { ok: true, safeName, validAvatar, flags };
}

export async function recordVerifiedStudioSession({
  user,
  session,
  shareToLeaderboard,
  streakDays,
  cosmetics,
  allowLeaderboardClaimDoc = false,
}: {
  user: LoungeUser;
  session: StudySessionLog;
  shareToLeaderboard: boolean;
  streakDays: number;
  cosmetics?: LeaderboardCosmeticPayload;
  allowLeaderboardClaimDoc?: boolean;
}): Promise<RecordSessionResult> {
  if (!isOnlineBrowser() || !user?.uid) {
    return { ok: false, error: "Sign in to record sessions online." };
  }
  if (isQuotaPaused()) {
    return { ok: false, error: "Quota cooldown active; saved locally." };
  }

  const durationSeconds = Math.max(60, Math.min(86400, Math.round(session.durationSeconds)));
  const creditedMinutes = Math.max(1, Math.min(1440, Math.round(durationSeconds / 60)));
  const sessionId = normalizeSessionId(session.id);
  const sessionDocId = `${user.uid}_${sessionId}`;
  // Clamp to local now so paused sessions and minor drift do not trip wall-clock bounds.
  const endedAtMs = Math.min(Math.round(session.endedAt || Date.now()), Date.now());
  const ageDays = Math.floor((Date.now() - endedAtMs) / 86400_000);
  const ageMin = Math.round((Date.now() - endedAtMs) / 60_000);
  if (Date.now() - endedAtMs > MAX_SESSION_LOOKBACK_MS - 60_000) {
    return {
      ok: false,
      code: "expired-window",
      error: `Latest block (${creditedMinutes}m, ${ageDays}d old) is older than the 30-day verified window. Finish any 1m+ focus session today to appear on the board.`,
    };
  }
  const startedAtMs = endedAtMs - durationSeconds * 1000;
  const weekKey = getCurrentIsoWeekKey(new Date(endedAtMs));
  const dailyDateKey = getTodayUtcDateKey(new Date(endedAtMs));
  const safeSubject = sanitizeSafeLabel(session.subject || "Focused Study", "Focused Study", 60);
  const safeStreak = Math.max(0, Math.min(3650, Math.round(streakDays)));
  const shardId = SHARD_IDS[Math.floor(Math.random() * SHARD_IDS.length)]!;

  let step = "identity";
  let diagFlags: LeaderboardIdentityFlags | null = null;
  let boardExistedBefore = false;
  let boardAgeSec: number | null = null;

  try {
    const identity = await resolveRuleSafeLeaderboardIdentity(user, shareToLeaderboard);
    if (!identity.ok) {
      return { ok: false, code: identity.code, error: identity.error };
    }
    const { safeName, validAvatar, flags } = identity;
    diagFlags = flags;

    step = "init";
    const [{ db }, { doc, runTransaction, serverTimestamp }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/firestore"),
    ]);

    const sessRef = doc(db, "studio_sessions", sessionDocId);
    const shardRef = doc(db, "studio_metrics", shardId);
    const boardRef = doc(db, "studio_leaderboard", user.uid);

    let wasDuplicate = false;

    await runTransaction(db, async (tx) => {
      step = "read-tx";
      const readTag = async <T,>(label: string, p: Promise<T>): Promise<T> => {
        try {
          return await p;
        } catch (e) {
          if (step === "read-tx") step = label;
          throw e;
        }
      };

      const [sessSnap, shardSnap, boardSnap] = await Promise.all([
        readTag("read-session", tx.get(sessRef)),
        readTag("read-shard", tx.get(shardRef)),
        shareToLeaderboard
          ? readTag("read-board", tx.get(boardRef))
          : Promise.resolve(null),
      ]);

      boardExistedBefore = Boolean(boardSnap && boardSnap.exists());
      if (boardSnap && boardSnap.exists()) {
        const prevUpdated = (boardSnap.data() as { updatedAt?: { toMillis?: () => number } })
          ?.updatedAt;
        const prevMs = prevUpdated?.toMillis?.();
        if (typeof prevMs === "number" && Number.isFinite(prevMs)) {
          boardAgeSec = Math.round((Date.now() - prevMs) / 1000);
        }
      }

      if (sessSnap.exists()) {
        wasDuplicate = true;
        return;
      }

      step = "write-commit";
      const stamp = serverTimestamp();

      tx.set(sessRef, {
        uid: user.uid,
        sessionId,
        shardId,
        startedAtMs,
        endedAtMs,
        durationSeconds,
        creditedMinutes,
        mode: session.mode,
        subject: safeSubject,
        weekKey,
        dateKey: dailyDateKey,
        createdAt: stamp,
      });

      const currMetric = shardSnap.exists()
        ? (shardSnap.data() as Partial<StudioCommunityStats>)
        : {};
      tx.set(shardRef, {
        uniqueUsers: Number(currMetric.uniqueUsers) || 0,
        totalSessions: (Number(currMetric.totalSessions) || 0) + 1,
        totalMinutes: (Number(currMetric.totalMinutes) || 0) + creditedMinutes,
        lastEventKind: "session",
        lastEventUid: user.uid,
        lastSessionDocId: sessionDocId,
        updatedAt: stamp,
      });

      if (shareToLeaderboard) {
        const prev =
          boardSnap && boardSnap.exists()
            ? (boardSnap.data() as {
                totalMinutes?: number;
                sessionsCount?: number;
                weeklyMinutes?: number;
                weeklySessions?: number;
                weekKey?: string;
                dailyDateKey?: string;
                dailyMinutes?: number;
                dailySessions?: number;
              })
            : null;
        const prevTotal = Number(prev?.totalMinutes) || 0;
        const prevCount = Number(prev?.sessionsCount) || 0;
        const sameWeek = prev?.weekKey === weekKey;
        const sameDay = prev?.dailyDateKey === dailyDateKey;
        const existingCosmetics = normalizeCosmeticPayload(
          prev as unknown as LeaderboardCosmeticPayload
        );
        const incomingCosmetics = normalizeCosmeticPayload(cosmetics);

        tx.set(boardRef, {
          uid: user.uid,
          displayName: safeName,
          avatar: validAvatar,
          totalMinutes: prevTotal + creditedMinutes,
          sessionsCount: prevCount + 1,
          weeklyMinutes: (sameWeek ? Number(prev?.weeklyMinutes) || 0 : 0) + creditedMinutes,
          weeklySessions: (sameWeek ? Number(prev?.weeklySessions) || 0 : 0) + 1,
          weekKey,
          dailyDateKey,
          dailyMinutes: (sameDay ? Number(prev?.dailyMinutes) || 0 : 0) + creditedMinutes,
          dailySessions: (sameDay ? Number(prev?.dailySessions) || 0 : 0) + 1,
          streakDays: safeStreak,
          lastSessionDocId: sessionDocId,
          lastSessionMinutes: creditedMinutes,
          lastSubject: safeSubject,
          lastMode: session.mode,
          ...existingCosmetics,
          ...incomingCosmetics,
          updatedAt: stamp,
        });
      }
    });

    if (wasDuplicate) {
      if (
        allowLeaderboardClaimDoc &&
        shareToLeaderboard &&
        !boardExistedBefore &&
        !sessionId.endsWith("_lb")
      ) {
        return recordVerifiedStudioSession({
          user,
          session: { ...session, id: `${sessionId.slice(0, 61)}_lb` },
          shareToLeaderboard: true,
          streakDays,
          cosmetics,
          allowLeaderboardClaimDoc: false,
        });
      }
      return { ok: true, duplicate: true, leaderboardUpdated: false, weekKey };
    }

    try {
      localStorage.removeItem(METRICS_CACHE_KEY);
    } catch {}
    if (shareToLeaderboard) {
      delete leaderboardCache.weekly;
      delete leaderboardCache["all-time"];
    }
    return { ok: true, duplicate: false, leaderboardUpdated: shareToLeaderboard, weekKey };
  } catch (err) {
    noteQuotaError(err);
    const code = (err as { code?: string })?.code || "";
    const rawMsg =
      err instanceof Error
        ? err.message.replace(/\s+/g, " ").trim().slice(0, 120)
        : String(err).slice(0, 120);
    console.warn("Session commit failed:", { step, code, rawMsg, err });

    let probeNote = "";
    if (code === "permission-denied") {
      try {
        const [{ db }, { doc, getDoc }] = await Promise.all([
          import("@/lib/firebase"),
          import("firebase/firestore"),
        ]);
        const classify = (r: PromiseSettledResult<{ exists: () => boolean }>) => {
          if (r.status === "fulfilled") return r.value.exists() ? "exists" : "missing";
          const c = (r.reason as { code?: string })?.code || "err";
          return c === "permission-denied" ? "denied" : c;
        };
        const [pSess, pShard, pBoard] = await Promise.allSettled([
          getDoc(doc(db, "studio_sessions", sessionDocId)),
          getDoc(doc(db, "studio_metrics", shardId)),
          getDoc(doc(db, "studio_leaderboard", user.uid)),
        ]);
        probeNote = `sess=${classify(pSess)} shard=${classify(pShard)} board=${classify(pBoard)}`;
      } catch {
        probeNote = "probe=err";
      }
    }

    const flagNote = diagFlags
      ? `host=${diagFlags.isHost ? 1 : 0} ver=${diagFlags.emailVer ? 1 : 0} tokLen=${diagFlags.tokNameLen} match=${diagFlags.nameMatch ? 1 : 0} resv=${diagFlags.reserved ? 1 : 0} av=${diagFlags.avatarOk ? 1 : 0}`
      : "flags=none";
    const metaNote = `step=${step} mode=${session.mode} dur=${durationSeconds}s cm=${creditedMinutes} age=${ageMin}m subjLen=${safeSubject.length} sh=${shardId} bEx=${boardExistedBefore ? 1 : 0}${boardAgeSec !== null ? ` bAge=${boardAgeSec}s` : ""}`;

    return {
      ok: false,
      code,
      error:
        code === "permission-denied"
          ? `Session could not be verified (${rawMsg} | ${metaNote} | ${flagNote}${probeNote ? ` | ${probeNote}` : ""}).`
          : `Could not reach database (${code || "error"}: ${rawMsg}). Kept safely in local workspace.`,
    };
  }
}

export interface LeaderboardFetchResult {
  entries: LeaderboardEntry[];
  error?: string;
}

/**
 * Read top 25 participants for the selected timeframe (authenticated users only).
 * Weekly view filters `where("weekKey", "==", currentWeekKey)` BEFORE sorting and limiting.
 */
export async function fetchLeaderboardWithStatus(
  forceRefresh = false,
  limitCount = 25,
  timeframe: LeaderboardTimeframe = "weekly"
): Promise<LeaderboardFetchResult> {
  if (!isOnlineBrowser()) {
    return { entries: [], error: "Leaderboard requires an online connection." };
  }
  if (isQuotaPaused()) {
    return {
      entries: [],
      error: `Database quota cooldown active (${getQuotaPauseRemainingMinutes()}m remaining).`,
    };
  }
  const boundedLimit = Math.max(1, Math.min(30, limitCount));
  const cached = leaderboardCache[timeframe];
  if (
    !forceRefresh &&
    cached &&
    Date.now() - cached.fetchedAt < LEADERBOARD_TTL_MS
  ) {
    return { entries: cached.entries };
  }

  try {
    const [{ db }, { collection, getDocs, limit, orderBy, query, where }] =
      await Promise.all([
        import("@/lib/firebase"),
        import("firebase/firestore"),
      ]);
    const currentWeekKey = getCurrentIsoWeekKey();
    const q =
      timeframe === "weekly"
        ? query(
            collection(db, "studio_leaderboard"),
            where("weekKey", "==", currentWeekKey),
            orderBy("weeklyMinutes", "desc"),
            limit(boundedLimit)
          )
        : query(
            collection(db, "studio_leaderboard"),
            orderBy("totalMinutes", "desc"),
            limit(boundedLimit)
          );

    const snap = await getDocs(q);
    const entries: LeaderboardEntry[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      const updatedAt = d.updatedAt as { toMillis?: () => number } | undefined;
      entries.push({
        uid: (typeof d.uid === "string" && d.uid) || docSnap.id,
        displayName: cleanText(d.displayName, 40) || "Student",
        avatar: sanitizeAvatarUrl(d.avatar) ?? null,
        totalMinutes: Number(d.totalMinutes) || 0,
        sessionsCount: Number(d.sessionsCount) || 0,
        weeklyMinutes: Number(d.weeklyMinutes) || 0,
        weeklySessions: Number(d.weeklySessions) || 0,
        weekKey: typeof d.weekKey === "string" ? d.weekKey : currentWeekKey,
        dailyDateKey: typeof d.dailyDateKey === "string" ? d.dailyDateKey : "",
        dailyMinutes: Number(d.dailyMinutes) || 0,
        dailySessions: Number(d.dailySessions) || 0,
        streakDays: Number(d.streakDays) || 0,
        lastSessionDocId: typeof d.lastSessionDocId === "string" ? d.lastSessionDocId : "",
        lastSessionMinutes: Number(d.lastSessionMinutes) || 0,
        lastSubject:
          typeof d.lastSubject === "string" ? d.lastSubject : "Focused Study",
        lastMode: (d.lastMode as TimerMode) || "pomodoro",
        updatedAtMs: updatedAt?.toMillis?.() ?? 0,
        activeSpiritId: isWaterSpiritId(d.activeSpiritId) ? d.activeSpiritId : undefined,
        avatarFrameId:
          d.avatarFrameId === "none" || isWaterSpiritId(d.avatarFrameId)
            ? d.avatarFrameId
            : undefined,
        bannerId:
          d.bannerId === "none" || isWaterSpiritId(d.bannerId)
            ? d.bannerId
            : undefined,
        profileEffectId:
          d.profileEffectId === "none" || isWaterSpiritId(d.profileEffectId)
            ? d.profileEffectId
            : undefined,
        spiritLevel:
          typeof d.spiritLevel === "number" ? Math.max(1, Math.min(99, d.spiritLevel)) : undefined,
        unlockedSpiritCount:
          typeof d.unlockedSpiritCount === "number"
            ? Math.max(1, Math.min(8, d.unlockedSpiritCount))
            : undefined,
        hydrationStreakDays:
          typeof d.hydrationStreakDays === "number"
            ? Math.max(0, Math.min(3650, d.hydrationStreakDays))
            : undefined,
      });
    });
    leaderboardCache[timeframe] = { fetchedAt: Date.now(), entries };
    return { entries };
  } catch (err) {
    noteQuotaError(err);
    const code = (err as { code?: string })?.code || "";
    console.warn("Leaderboard query failed:", err);
    return {
      entries: [],
      error:
        code === "failed-precondition"
          ? "Leaderboard index is still building or missing in Firestore (failed-precondition)."
          : code === "permission-denied"
          ? "Leaderboard read blocked by Firestore rules (permission-denied)."
          : code === "resource-exhausted"
          ? "Firestore quota temporarily exhausted. Retry shortly."
          : `Could not load leaderboard (${code || "network error"}).`,
    };
  }
}

export async function fetchLeaderboardEntries(
  forceRefresh = false,
  limitCount = 25,
  timeframe: LeaderboardTimeframe = "weekly"
): Promise<LeaderboardEntry[]> {
  const res = await fetchLeaderboardWithStatus(forceRefresh, limitCount, timeframe);
  return res.entries;
}

export async function updateLeaderboardProfileCosmetics({
  user,
  cosmetics,
}: {
  user: LoungeUser;
  cosmetics: LeaderboardCosmeticPayload;
}): Promise<{ ok: boolean; cooldown?: boolean; missingRow?: boolean; error?: string }> {
  if (!isOnlineBrowser() || !user?.uid) {
    return { ok: false, error: "Sign in to update your leaderboard card." };
  }
  if (isQuotaPaused()) {
    return { ok: false, error: "Quota cooldown active; saved locally." };
  }
  const cleanCos = normalizeCosmeticPayload(cosmetics);

  try {
    const identity = await resolveRuleSafeLeaderboardIdentity(user, true);
    if (!identity.ok) {
      return { ok: false, error: identity.error };
    }
    const { safeName, validAvatar } = identity;

    const [{ db }, { doc, runTransaction, serverTimestamp }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/firestore"),
    ]);
    const boardRef = doc(db, "studio_leaderboard", user.uid);
    let updated = false;

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(boardRef);
      if (!snap.exists()) return;
      const prev = snap.data() as Record<string, unknown>;
      const existingCos = normalizeCosmeticPayload(
        prev as unknown as LeaderboardCosmeticPayload
      );
      tx.set(boardRef, {
        uid: user.uid,
        displayName: safeName,
        avatar: validAvatar,
        totalMinutes: prev.totalMinutes,
        sessionsCount: prev.sessionsCount,
        weeklyMinutes: prev.weeklyMinutes,
        weeklySessions: prev.weeklySessions,
        weekKey: prev.weekKey,
        dailyDateKey: prev.dailyDateKey,
        dailyMinutes: prev.dailyMinutes,
        dailySessions: prev.dailySessions,
        streakDays: prev.streakDays,
        lastSessionDocId: prev.lastSessionDocId,
        lastSessionMinutes: prev.lastSessionMinutes,
        lastSubject: prev.lastSubject,
        lastMode: prev.lastMode,
        ...existingCos,
        ...cleanCos,
        updatedAt: serverTimestamp(),
      });
      updated = true;
    });

    if (!updated) {
      return {
        ok: false,
        missingRow: true,
        error: "Complete and post at least 1 study session to appear on the public leaderboard.",
      };
    }
    delete leaderboardCache.weekly;
    delete leaderboardCache["all-time"];
    return { ok: true };
  } catch (err) {
    noteQuotaError(err);
    const code = (err as { code?: string })?.code || "";
    const isCooldown = code === "permission-denied" || code === "failed-precondition";
    return {
      ok: false,
      cooldown: isCooldown,
      error: isCooldown
        ? "Please wait 10 seconds before updating card styling again."
        : "Could not save card styling right now; saved locally.",
    };
  }
}

/** Delete user's leaderboard entry explicitly returning success or failure. */
export async function removeLeaderboardEntry(
  uid: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isOnlineBrowser() || !uid) {
    return { ok: false, error: "Not signed in." };
  }
  try {
    const [{ db }, { deleteDoc, doc }] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/firestore"),
    ]);
    await deleteDoc(doc(db, "studio_leaderboard", uid));
    delete leaderboardCache.weekly;
    delete leaderboardCache["all-time"];
    return { ok: true };
  } catch (err) {
    noteQuotaError(err);
    const code = (err as { code?: string })?.code || "";
    console.warn("Could not remove leaderboard entry:", err);
    return {
      ok: false,
      error:
        code === "permission-denied"
          ? "Permission denied removing leaderboard entry."
          : "Could not reach Firestore to remove leaderboard entry.",
    };
  }
}

/**
 * Self-service complete account and Study Studio cloud data deletion:
 * removes `studio_leaderboard/{uid}`, `studio_profiles/{uid}`, all user `studio_sessions`
 * documents, local per-UID keys, and deletes the Firebase Auth account.
 */
export async function deleteAccountAndCloudData(uid: string): Promise<{
  ok: boolean;
  requiresRecentLogin?: boolean;
  error?: string;
}> {
  if (!isOnlineBrowser() || !uid) {
    return { ok: false, error: "Sign in first to delete cloud account data." };
  }
  try {
    const [
      { auth, db },
      { collection, deleteDoc, doc, getDocs, limit, query, where, writeBatch },
    ] = await Promise.all([
      import("@/lib/firebase"),
      import("firebase/firestore"),
    ]);

    await Promise.all([
      deleteDoc(doc(db, "studio_leaderboard", uid)),
      deleteDoc(doc(db, "studio_profiles", uid)),
    ]);

    const sessQ = query(
      collection(db, "studio_sessions"),
      where("uid", "==", uid),
      limit(200)
    );
    const sessSnap = await getDocs(sessQ);
    if (!sessSnap.empty) {
      const batch = writeBatch(db);
      sessSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }

    delete leaderboardCache.weekly;
    delete leaderboardCache["all-time"];

    if (auth.currentUser && auth.currentUser.uid === uid) {
      try {
        await auth.currentUser.delete();
      } catch (authErr) {
        const code = (authErr as { code?: string })?.code || "";
        if (code === "auth/requires-recent-login") {
          return {
            ok: false,
            requiresRecentLogin: true,
            error:
              "Your cloud profile, sessions, and leaderboard row were deleted. Re-authenticate with Google once to remove your Auth login record.",
          };
        }
        throw authErr;
      }
    }

    return { ok: true };
  } catch (err) {
    noteQuotaError(err);
    console.warn("Account deletion failed:", err);
    return {
      ok: false,
      error: "Could not complete cloud deletion right now. Email parthkhansali@gmail.com for manual removal.",
    };
  }
}
