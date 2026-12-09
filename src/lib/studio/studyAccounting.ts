import type { StudySessionLog } from "@/types/studio";

export interface UncoveredInterval {
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
}

/**
 * Compute non-overlapping wall-clock intervals between `[newStartMs, newEndMs]` and
 * already recorded study logs so running N simultaneous timers never multiplies study time
 * or leaderboard minutes for the same wall-clock interval.
 */
export function extractUncoveredIntervals(
  newStartMs: number,
  newEndMs: number,
  existingLogs: Pick<StudySessionLog, "startedAt" | "endedAt">[]
): UncoveredInterval[] {
  if (!Number.isFinite(newStartMs) || !Number.isFinite(newEndMs) || newEndMs <= newStartMs) {
    return [];
  }

  // Gather and merge existing intervals intersecting [newStartMs, newEndMs]
  const overlaps: Array<[number, number]> = [];
  for (const log of existingLogs) {
    if (
      typeof log.startedAt !== "number" ||
      typeof log.endedAt !== "number" ||
      log.endedAt <= newStartMs ||
      log.startedAt >= newEndMs
    ) {
      continue;
    }
    overlaps.push([
      Math.max(newStartMs, log.startedAt),
      Math.min(newEndMs, log.endedAt),
    ]);
  }

  if (overlaps.length === 0) {
    const secs = Math.round((newEndMs - newStartMs) / 1000);
    return secs >= 10 ? [{ startedAt: newStartMs, endedAt: newEndMs, durationSeconds: secs }] : [];
  }

  overlaps.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const [s, e] of overlaps) {
    const last = merged[merged.length - 1];
    if (!last || s > last[1]) {
      merged.push([s, e]);
    } else {
      last[1] = Math.max(last[1], e);
    }
  }

  const uncovered: UncoveredInterval[] = [];
  let cursor = newStartMs;
  for (const [covStart, covEnd] of merged) {
    if (covStart > cursor) {
      const dur = Math.round((covStart - cursor) / 1000);
      if (dur >= 10) {
        uncovered.push({ startedAt: cursor, endedAt: covStart, durationSeconds: dur });
      }
    }
    cursor = Math.max(cursor, covEnd);
  }
  if (newEndMs > cursor) {
    const dur = Math.round((newEndMs - cursor) / 1000);
    if (dur >= 10) {
      uncovered.push({ startedAt: cursor, endedAt: newEndMs, durationSeconds: dur });
    }
  }

  return uncovered;
}
