import type { StudioPersistedState, TimerMode, TimerPhase } from "@/types/studio";

export const HEARTBEAT_WRITE_INTERVAL_MS = 20_000;
export const CLOSED_GRACE_MS = 2 * 60_000;
export const CRASH_OR_UNTRACKED_GAP_MS = 15 * 60_000;
export const SLEEP_GAP_MS = 2 * 60 * 60_000;

export interface StudioHeartbeatRecord {
  lastAliveAtMs: number;
  closedAtMs: number | null;
  frozenAtMs: number | null;
  pipActive?: boolean;
}

export interface RecoveredTimerSummary {
  id: string;
  title: string;
  mode: TimerMode;
  phase: TimerPhase;
  elapsedMs: number;
  pausedAtMs: number;
  countsTowardStudy: boolean;
}

export interface RecoveredPauseNotice {
  id: string;
  reason: "closed" | "sleep";
  pausedAtMs: number;
  awayMs: number;
  timers: RecoveredTimerSummary[];
}

export function heartbeatKeyForStorageKey(storageKey: string): string {
  return `${storageKey}_hb`;
}

export function readHeartbeatRecord(storageKey: string): StudioHeartbeatRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(heartbeatKeyForStorageKey(storageKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudioHeartbeatRecord>;
    if (!parsed || typeof parsed.lastAliveAtMs !== "number" || !Number.isFinite(parsed.lastAliveAtMs)) {
      return null;
    }
    return {
      lastAliveAtMs: parsed.lastAliveAtMs,
      closedAtMs:
        typeof parsed.closedAtMs === "number" && Number.isFinite(parsed.closedAtMs)
          ? parsed.closedAtMs
          : null,
      frozenAtMs:
        typeof parsed.frozenAtMs === "number" && Number.isFinite(parsed.frozenAtMs)
          ? parsed.frozenAtMs
          : null,
      pipActive: Boolean(parsed.pipActive),
    };
  } catch {
    return null;
  }
}

export function writeHeartbeatRecord(
  storageKey: string,
  record: StudioHeartbeatRecord | null
): void {
  if (typeof window === "undefined") return;
  const key = heartbeatKeyForStorageKey(storageKey);
  try {
    if (!record) {
      window.localStorage.removeItem(key);
      return;
    }
    window.localStorage.setItem(key, JSON.stringify(record));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

function clampMs(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export interface ReconcileResult {
  state: StudioPersistedState;
  changed: boolean;
  notice: RecoveredPauseNotice | null;
}

/**
 * Pause timers that kept `running: true` across a closed browser/tab (`closedAtMs`),
 * a crash (`lastAliveAtMs`), or a long OS sleep (`> 2h` gap), while keeping background tabs,
 * Chromium Memory Saver freezes (< 2h), Picture-in-Picture, and quick refreshes (< 2m) running.
 */
export function reconcileTimersWithHeartbeat(
  state: StudioPersistedState,
  hb: StudioHeartbeatRecord | null,
  nowMs: number,
  mode: "boot" | "wake",
  inMemoryLastAliveMs?: number
): ReconcileResult {
  const entries = Object.values(state.timers ?? {});
  const runningEntries = entries.filter(
    (t) => t.runtime.running && typeof t.runtime.startedAtMs === "number"
  );
  if (runningEntries.length === 0) {
    return { state, changed: false, notice: null };
  }

  let globalPauseDecision:
    | { shouldPause: true; pausedAtMs: number; awayMs: number; reason: "closed" | "sleep" }
    | { shouldPause: false } = { shouldPause: false };

  if (mode === "wake") {
    if (typeof inMemoryLastAliveMs === "number" && Number.isFinite(inMemoryLastAliveMs)) {
      const awayMs = Math.max(0, nowMs - inMemoryLastAliveMs);
      if (awayMs > SLEEP_GAP_MS) {
        globalPauseDecision = {
          shouldPause: true,
          pausedAtMs: inMemoryLastAliveMs,
          awayMs,
          reason: "sleep",
        };
      }
    }
  } else if (hb) {
    if (hb.closedAtMs !== null) {
      const anchor = Math.max(hb.lastAliveAtMs, hb.closedAtMs);
      const awayMs = Math.max(0, nowMs - anchor);
      if (awayMs > CLOSED_GRACE_MS) {
        globalPauseDecision = {
          shouldPause: true,
          pausedAtMs: anchor,
          awayMs,
          reason: "closed",
        };
      }
    } else if (hb.frozenAtMs !== null) {
      // Tab frozen by browser Memory Saver without explicit close: tolerate up to 2h for background studying.
      const anchor = Math.max(hb.lastAliveAtMs, hb.frozenAtMs);
      const awayMs = Math.max(0, nowMs - anchor);
      if (awayMs > SLEEP_GAP_MS) {
        globalPauseDecision = {
          shouldPause: true,
          pausedAtMs: anchor,
          awayMs,
          reason: "sleep",
        };
      }
    } else {
      const awayMs = Math.max(0, nowMs - hb.lastAliveAtMs);
      if (awayMs > CRASH_OR_UNTRACKED_GAP_MS) {
        globalPauseDecision = {
          shouldPause: true,
          pausedAtMs: hb.lastAliveAtMs,
          awayMs,
          reason: "sleep",
        };
      }
    }
  }

  const nextTimers = { ...state.timers };
  const recoveredTimers: RecoveredTimerSummary[] = [];
  let maxAwayMs = 0;
  let representativePausedAt = nowMs;
  let representativeReason: "closed" | "sleep" = "sleep";

  for (const timer of runningEntries) {
    const startedAtMs = timer.runtime.startedAtMs as number;
    let decision = globalPauseDecision;

    // Fallback for legacy pre-heartbeat localStorage timers left running for >2h
    if (!decision.shouldPause && mode === "boot" && !hb) {
      const awaySinceStart = Math.max(0, nowMs - startedAtMs);
      if (awaySinceStart > SLEEP_GAP_MS) {
        decision = {
          shouldPause: true,
          pausedAtMs: startedAtMs,
          awayMs: awaySinceStart,
          reason: "sleep",
        };
      }
    }

    if (!decision.shouldPause) continue;

    const effectiveEndMs = clampMs(decision.pausedAtMs, startedAtMs, nowMs);
    let nextAccMs =
      timer.runtime.accumulatedElapsedMs + Math.max(0, effectiveEndMs - startedAtMs);

    const isCountdown =
      timer.settings.mode === "marathon" ||
      timer.settings.mode === "pomodoro" ||
      (timer.settings.mode === "flowtime" && timer.runtime.phase !== "focus");
    if (isCountdown && timer.runtime.targetDurationMs > 0) {
      nextAccMs = Math.min(timer.runtime.targetDurationMs, nextAccMs);
    }

    nextTimers[timer.id] = {
      ...timer,
      runtime: {
        ...timer.runtime,
        running: false,
        startedAtMs: null,
        accumulatedElapsedMs: nextAccMs,
      },
    };

    const title =
      state.widgets.find((w) => w.id === timer.id)?.title ||
      timer.subject ||
      "Study Timer";

    recoveredTimers.push({
      id: timer.id,
      title,
      mode: timer.settings.mode,
      phase: timer.runtime.phase,
      elapsedMs: nextAccMs,
      pausedAtMs: effectiveEndMs,
      countsTowardStudy: timer.countsTowardStudy,
    });

    if (decision.awayMs >= maxAwayMs) {
      maxAwayMs = decision.awayMs;
      representativePausedAt = effectiveEndMs;
      representativeReason = decision.reason;
    }
  }

  if (recoveredTimers.length === 0) {
    return { state, changed: false, notice: null };
  }

  const nextPrimaryRuntime = nextTimers.timer?.runtime ?? state.runtime;
  return {
    state: {
      ...state,
      timers: nextTimers,
      runtime: nextPrimaryRuntime,
    },
    changed: true,
    notice: {
      id: `recover_${nowMs}`,
      reason: representativeReason,
      pausedAtMs: representativePausedAt,
      awayMs: maxAwayMs,
      timers: recoveredTimers,
    },
  };
}

export function formatShortDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  return `${Math.max(1, minutes)}m`;
}
