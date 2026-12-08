"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { NumericDraftInput } from "@/components/studio/NumericDraftInput";
import { StudioDialog } from "@/components/studio/StudioDialog";
import { CompanionEmptyState } from "@/components/studio/StudioStates";
import { getLocalDateKey, STUDY_SCIENCE_CARDS } from "@/lib/studio/studyScience";
import type { DailyArchiveMap } from "@/lib/studio/useStudioStoreHelpers";
import type { CompanionId, StudySessionLog, TimerMode } from "@/types/studio";

const subscribeNoop = () => () => {};

interface ScienceAnalyticsDialogProps {
  open: boolean;
  onClose: () => void;
  logs: StudySessionLog[];
  dailyArchive?: DailyArchiveMap;
  dailyGoalMinutes: number;
  companionId: CompanionId;
  customCompanionUrl: string | null;
  onSetDailyGoal: (minutes: number) => void;
  onApplyMethodMode: (mode: TimerMode) => void;
}

export function ScienceAnalyticsDialog({
  open,
  onClose,
  logs,
  dailyArchive,
  dailyGoalMinutes,
  companionId,
  customCompanionUrl,
  onSetDailyGoal,
  onApplyMethodMode,
}: ScienceAnalyticsDialogProps) {
  const [tab, setTab] = useState<"analytics" | "science">("analytics");
  const isClient = useSyncExternalStore(subscribeNoop, () => true, () => false);

  const stats = useMemo(() => {
    if (!isClient) {
      return {
        totalHours: "0.0",
        totalSessions: logs.length,
        cells: [],
        subjects: [],
        recentLogs: [],
      };
    }
    const byDate = new Map<string, number>();
    const bySubject = new Map<string, number>();
    let totalSec = 0;
    let totalSessionsCount = logs.length;

    if (dailyArchive) {
      for (const [day, entry] of Object.entries(dailyArchive)) {
        if (!entry) continue;
        totalSec += entry.seconds || 0;
        totalSessionsCount += entry.sessions || 0;
        byDate.set(day, (byDate.get(day) ?? 0) + (entry.seconds || 0));
      }
    }

    for (const log of logs) {
      totalSec += log.durationSeconds;
      byDate.set(log.dateKey, (byDate.get(log.dateKey) ?? 0) + log.durationSeconds);
      const subj = log.subject || "General Study";
      bySubject.set(subj, (bySubject.get(subj) ?? 0) + log.durationSeconds);
    }

    // Build 112-day (16-week) heatmap cells ending today
    const cells: Array<{ dateKey: string; minutes: number; level: number }> = [];
    const today = new Date();
    for (let i = 111; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = getLocalDateKey(d);
      const mins = Math.round((byDate.get(key) ?? 0) / 60);
      const level =
        mins === 0 ? 0 : mins < 45 ? 1 : mins < 120 ? 2 : mins < 240 ? 3 : 4;
      cells.push({ dateKey: key, minutes: mins, level });
    }

    const subjects = Array.from(bySubject.entries())
      .map(([name, sec]) => ({ name, minutes: Math.round(sec / 60) }))
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 6);

    return {
      totalHours: (totalSec / 3600).toFixed(1),
      totalSessions: totalSessionsCount,
      cells,
      subjects,
      recentLogs: [...logs].reverse().slice(0, 8),
    };
  }, [isClient, logs, dailyArchive]);

  return (
    <StudioDialog
      open={open}
      onClose={onClose}
      title="Study Science & Focus Heatmap"
      subtitle="Peer-reviewed focus protocols paired with your local study history."
    >
      <div className="mb-5 flex gap-2 border-b border-[var(--st-border)] pb-3">
        <button
          type="button"
          onClick={() => setTab("analytics")}
          className={`studio-btn !min-h-8 text-xs ${
            tab === "analytics" ? "studio-btn-primary" : ""
          }`}
        >
          Heatmap & Logs
        </button>
        <button
          type="button"
          onClick={() => setTab("science")}
          className={`studio-btn !min-h-8 text-xs ${
            tab === "science" ? "studio-btn-primary" : ""
          }`}
        >
          Peer-Reviewed Study Methods
        </button>
      </div>

      {tab === "analytics" ? (
        <div className="space-y-5 text-xs">
          {/* Summary Strip */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[var(--st-border)] bg-black/20 p-3">
              <p className="text-[11px] opacity-70">Total Focused Time</p>
              <p className="studio-digit mt-1 text-2xl font-semibold">
                {stats.totalHours}h
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--st-border)] bg-black/20 p-3">
              <p className="text-[11px] opacity-70">Completed Blocks</p>
              <p className="studio-digit mt-1 text-2xl font-semibold">
                {stats.totalSessions}
              </p>
            </div>
            <label className="flex flex-col justify-between rounded-2xl border border-[var(--st-border)] bg-black/20 p-3">
              <span className="text-[11px] opacity-70">Daily Goal (minutes)</span>
              <NumericDraftInput
                min={15}
                max={1440}
                step={15}
                value={dailyGoalMinutes}
                onCommit={onSetDailyGoal}
                className="studio-digit mt-1 w-24 rounded-lg border border-[var(--st-border)] bg-black/30 px-2 py-0.5 text-lg font-semibold"
              />
            </label>
          </div>

          {/* 16-Week Heatmap */}
          <section className="space-y-2">
            <h3 className="font-semibold uppercase tracking-wider opacity-70">
              16-Week Consistency Heatmap
            </h3>
            <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto rounded-2xl border border-[var(--st-border)] bg-black/25 p-3">
              {stats.cells.map((cell) => (
                <div
                  key={cell.dateKey}
                  title={`${cell.dateKey}: ${cell.minutes}m focused`}
                  className="h-3.5 w-3.5 rounded-[4px]"
                  style={{
                    backgroundColor:
                      cell.level === 0
                        ? "var(--st-ring-track)"
                        : "var(--st-accent)",
                    opacity:
                      cell.level === 0
                        ? 1
                        : cell.level === 1
                        ? 0.35
                        : cell.level === 2
                        ? 0.6
                        : cell.level === 3
                        ? 0.82
                        : 1,
                  }}
                />
              ))}
            </div>
          </section>

          {stats.recentLogs.length === 0 ? (
            <CompanionEmptyState
              companionId={companionId}
              customUrl={customCompanionUrl}
              title="Your heatmap is waiting for Block 1"
              hint="Complete a Pomodoro, Flowtime sprint, or Stopwatch log to paint today's square."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <section className="space-y-2">
                <h3 className="font-semibold uppercase tracking-wider opacity-70">
                  Top Subjects
                </h3>
                <div className="space-y-2">
                  {stats.subjects.map((sub) => (
                    <div
                      key={sub.name}
                      className="flex items-center justify-between rounded-xl border border-[var(--st-border)] bg-black/20 px-3 py-2"
                    >
                      <span className="truncate font-medium">{sub.name}</span>
                      <span className="studio-digit text-[var(--st-secondary)]">
                        {sub.minutes}m
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="font-semibold uppercase tracking-wider opacity-70">
                  Recent Sessions & Recall Notes
                </h3>
                <div className="space-y-2">
                  {stats.recentLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl border border-[var(--st-border)] bg-black/20 px-3 py-2"
                    >
                      <div className="flex justify-between font-medium">
                        <span className="truncate">{log.subject}</span>
                        <span className="opacity-75">
                          {Math.round(log.durationSeconds / 60)}m ({log.mode})
                        </span>
                      </div>
                      {log.recallNote && (
                        <p className="mt-1 text-[11px] opacity-80">
                          Recall: {log.recallNote}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          {STUDY_SCIENCE_CARDS.map((card) => (
            <article
              key={card.id}
              className="rounded-2xl border border-[var(--st-border)] bg-black/20 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="studio-display text-lg font-semibold">
                    {card.name}
                  </h3>
                  <p className="text-[11px] text-[var(--st-secondary)]">
                    {card.citation}
                  </p>
                </div>
                {(card.id === "flowtime" || card.id === "pomodoro") && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyMethodMode(
                        card.id === "flowtime" ? "flowtime" : "pomodoro"
                      );
                      onClose();
                    }}
                    className="studio-btn studio-btn-primary !min-h-7 !px-3 text-[11px]"
                  >
                    Switch to {card.id === "flowtime" ? "Flowtime" : "Pomodoro"}
                  </button>
                )}
              </div>
              <p className="mt-2 leading-relaxed opacity-85">{card.finding}</p>
              <p className="mt-1.5 text-[11px] opacity-75">
                <strong>Best fit:</strong> {card.whenToUse}
              </p>
              <p className="mt-1 text-[11px] text-[var(--st-accent)]">
                <strong>How this studio helps:</strong> {card.inAppHook}
              </p>
            </article>
          ))}
        </div>
      )}
    </StudioDialog>
  );
}
