"use client";

import { useMemo, useSyncExternalStore } from "react";
import { getLocalDateKey } from "@/lib/studio/studyScience";
import type { DailyArchiveMap } from "@/lib/studio/useStudioStoreHelpers";
import type { StudySessionLog } from "@/types/studio";

const subscribeNoop = () => () => {};

interface StatsMiniWidgetProps {
  logs: StudySessionLog[];
  dailyArchive?: DailyArchiveMap;
  liveActiveSeconds: number;
  dailyGoalMinutes: number;
  width?: number;
  height?: number;
  filmMode: boolean;
  onOpenAnalytics: () => void;
}

export function StatsMiniWidget({
  logs,
  dailyArchive,
  liveActiveSeconds,
  dailyGoalMinutes,
  width = 240,
  height = 112,
  filmMode,
  onOpenAnalytics,
}: StatsMiniWidgetProps) {
  const isClient = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const kpiFontPx = Math.round(
    Math.max(20, Math.min(width * 0.11, height * 0.28))
  );
  const summary = useMemo(() => {
    if (!isClient) {
      return {
        todayLabel: "00h 00m",
        blocksToday: 0,
        streak: 0,
        goalPct: 0,
      };
    }
    const todayKey = getLocalDateKey();
    const todayLogs = logs.filter((l) => l.dateKey === todayKey);
    const archivedToday = dailyArchive?.[todayKey];
    const loggedTodaySeconds =
      (archivedToday?.seconds ?? 0) +
      todayLogs.reduce((sum, l) => sum + l.durationSeconds, 0);
    const totalTodaySeconds = loggedTodaySeconds + liveActiveSeconds;

    // Streak calculation (includes folded dailyArchive days)
    const uniqueDays = new Set(logs.map((l) => l.dateKey));
    if (dailyArchive) {
      for (const [day, entry] of Object.entries(dailyArchive)) {
        if (entry && entry.seconds > 0) uniqueDays.add(day);
      }
    }
    if (totalTodaySeconds >= 60) uniqueDays.add(todayKey);
    let streak = 0;
    const cursor = new Date();
    for (let i = 0; i < 365; i += 1) {
      const key = getLocalDateKey(cursor);
      if (uniqueDays.has(key)) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    const hrs = Math.floor(totalTodaySeconds / 3600);
    const mins = Math.floor((totalTodaySeconds % 3600) / 60);
    const goalPct =
      dailyGoalMinutes > 0
        ? Math.min(100, Math.round((totalTodaySeconds / (dailyGoalMinutes * 60)) * 100))
        : 0;

    return {
      todayLabel: `${String(hrs).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m`,
      blocksToday: todayLogs.length + (archivedToday?.sessions ?? 0),
      streak,
      goalPct,
    };
  }, [isClient, logs, dailyArchive, liveActiveSeconds, dailyGoalMinutes]);

  return (
    <div className="flex flex-col gap-1.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] opacity-70">
          Focused Today
        </span>
        {!filmMode && (
          <button
            type="button"
            onClick={onOpenAnalytics}
            className="rounded-full border border-[var(--st-border)] px-2 py-0.5 text-[10px] hover:border-[var(--st-accent)]"
          >
            Heatmap
          </button>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <span
          style={{ fontSize: `${kpiFontPx}px` }}
          className="studio-digit font-semibold leading-none tracking-tight"
        >
          {summary.todayLabel}
        </span>
        <span className="text-[11px] font-medium text-[var(--st-secondary)]">
          {summary.streak}d streak
        </span>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--st-ring-track)]">
        <div
          className="h-full rounded-full bg-[var(--st-accent)] transition-all duration-300"
          style={{ width: `${summary.goalPct}%` }}
        />
      </div>

      <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5 text-[10px] opacity-70">
        <span>{summary.blocksToday} completed blocks</span>
        <span>{summary.goalPct}% daily goal</span>
      </div>
    </div>
  );
}
