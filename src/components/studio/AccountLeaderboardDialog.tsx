/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ActionProgressButton } from "@/components/ui/ActionProgressButton";
import { HoldToConfirmButton } from "@/components/ui/HoldToConfirmButton";
import { SlidingTabGroup } from "@/components/ui/SlidingTabGroup";
import { StudioDialog } from "@/components/studio/StudioDialog";
import { CloudSyncIcon, TrophyIcon } from "@/components/studio/StudyIcons";
import {
  FramedSpiritAvatar,
  getProfileBannerSrc,
  WatercolorChibiSprite,
} from "@/components/studio/WatercolorChibiArt";
import { formatGoogleAuthError, sanitizeAvatarUrl, type LoungeUser } from "@/lib/lounge";
import {
  computeFocusStreakDays,
  fetchLeaderboardWithStatus,
  fetchStudioCommunityStats,
  findLatestPostableStudyLog,
  getCurrentIsoWeekKey,
  getFocusLeagueBadge,
  getQuotaPauseRemainingMinutes,
  getWeekResetCountdown,
  type LeaderboardEntry,
  type LeaderboardTimeframe,
  type StudioCommunityStats,
} from "@/lib/studio/cloudSync";
import { WATER_SPIRIT_CATALOG, type HydrationMetrics } from "@/lib/studio/hydration";
import type { DailyArchiveMap } from "@/lib/studio/useStudioStoreHelpers";
import type { CosmeticThemeId, StudySessionLog, WaterSpiritId } from "@/types/studio";

interface AccountLeaderboardDialogProps {
  open: boolean;
  onClose: () => void;
  user: LoungeUser | null;
  authBusy: boolean;
  syncStatus: "local" | "syncing" | "synced" | "error";
  lastSyncedAtMs: number | null;
  shareToLeaderboard: boolean;
  logs: StudySessionLog[];
  dailyArchive?: DailyArchiveMap;
  hydrationMetrics?: HydrationMetrics;
  onUpdateProfileCosmetics?: (patch: {
    activeSpiritId?: WaterSpiritId;
    avatarFrameId?: CosmeticThemeId;
    bannerId?: CosmeticThemeId;
    profileEffectId?: CosmeticThemeId;
  }) => Promise<{ ok: boolean; error?: string }> | void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onToggleShareToLeaderboard: (next: boolean) => Promise<{ ok: boolean; error?: string }>;
  onPostLatestSession: () => Promise<{ ok: boolean; weekKey?: string; error?: string }>;
  activeRunningSeconds?: number;
  onPostRunningBlock?: () => Promise<{ ok: boolean; weekKey?: string; error?: string }>;
  onOpenFoodSupport?: () => void;
  onDeleteAccount: () => Promise<{ ok: boolean; requiresRecentLogin?: boolean; error?: string }>;
}

function formatFocusMinutes(totalMins: number): string {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function AccountLeaderboardDialog({
  open,
  onClose,
  user,
  authBusy,
  syncStatus,
  lastSyncedAtMs,
  shareToLeaderboard,
  logs,
  dailyArchive,
  hydrationMetrics,
  onUpdateProfileCosmetics,
  onSignIn,
  onSignOut,
  onSyncNow,
  onToggleShareToLeaderboard,
  onPostLatestSession,
  activeRunningSeconds = 0,
  onPostRunningBlock,
  onOpenFoodSupport,
  onDeleteAccount,
}: AccountLeaderboardDialogProps) {
  const [communityStats, setCommunityStats] = useState<StudioCommunityStats>({
    uniqueUsers: 0,
    totalSessions: 0,
    totalMinutes: 0,
  });
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [boardError, setBoardError] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<LeaderboardTimeframe>("weekly");
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [cosmeticTab, setCosmeticTab] = useState<"bundles" | "spirit" | "frame" | "banner">("bundles");

  const loadData = useCallback(
    async (force = false, nextFrame: LeaderboardTimeframe = timeframe) => {
      const statsPromise = fetchStudioCommunityStats(force);
      if (!user) {
        const stats = await statsPromise;
        setCommunityStats(stats);
        setEntries([]);
        return;
      }
      setLoadingBoard(true);
      try {
        const [stats, boardRes] = await Promise.all([
          statsPromise,
          fetchLeaderboardWithStatus(force, 25, nextFrame),
        ]);
        setCommunityStats(stats);
        setEntries(boardRes.entries);
        setBoardError(boardRes.error ?? null);
      } finally {
        setLoadingBoard(false);
      }
    },
    [timeframe, user]
  );

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void loadData(false, timeframe);
    });
    return () => {
      cancelled = true;
    };
  }, [open, loadData, timeframe]);

  const localStanding = useMemo(() => {
    const archivedSeconds = dailyArchive
      ? Object.values(dailyArchive).reduce((acc, d) => acc + (d?.seconds || 0), 0)
      : 0;
    const totalMinutes = Math.round(
      (archivedSeconds +
        logs.reduce((acc, l) => acc + (l.durationSeconds || 0), 0)) /
        60
    );
    const streakDays = computeFocusStreakDays(logs, dailyArchive);
    const currentWeekKey = getCurrentIsoWeekKey();
    // Derive local current-week minutes from ISO Monday boundary
    const now = new Date();
    const day = now.getDay() || 7;
    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(now.getDate() - (day - 1));
    const mondayMs = monday.getTime();
    const weeklyMinutes = Math.round(
      logs
        .filter((l) => l.startedAt >= mondayMs)
        .reduce((acc, l) => acc + (l.durationSeconds || 0), 0) / 60
    );
    return {
      totalMinutes,
      weeklyMinutes,
      streakDays,
      currentWeekKey,
    };
  }, [logs, dailyArchive]);

  const standingSummary = useMemo(() => {
    if (!user) return null;
    const myIdx = entries.findIndex((e) => e.uid === user.uid);
    const metricValue = (entry: LeaderboardEntry) =>
      timeframe === "weekly" ? entry.weeklyMinutes : entry.totalMinutes;
    const myEntry = myIdx >= 0 ? entries[myIdx] : null;
    const myMins = myEntry
      ? metricValue(myEntry)
      : timeframe === "weekly"
      ? localStanding.weeklyMinutes
      : localStanding.totalMinutes;
    const league = getFocusLeagueBadge(
      timeframe === "weekly" ? myMins : localStanding.weeklyMinutes
    );
    const aboveEntry = myIdx > 0 ? entries[myIdx - 1] : null;
    const gapToAbove = aboveEntry ? Math.max(1, metricValue(aboveEntry) - myMins) : 0;
    const entry25 = entries.length >= 25 ? entries[24] : null;
    const gapToTop25 =
      myIdx === -1 && entry25 ? Math.max(1, metricValue(entry25) - myMins) : 0;
    return {
      rank: myIdx >= 0 ? myIdx + 1 : null,
      mins: myMins,
      streakDays: myEntry?.streakDays ?? localStanding.streakDays,
      league,
      aboveName: aboveEntry?.displayName ?? null,
      gapToAbove,
      gapToTop25,
    };
  }, [entries, localStanding, timeframe, user]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      await onSignIn();
    } catch (err) {
      setAuthError(formatGoogleAuthError(err));
    }
  };

  const handlePostLatest = async (): Promise<boolean> => {
    setActionError(null);
    const res = await onPostLatestSession();
    if (res.ok) {
      const targetFrame =
        res.weekKey && res.weekKey !== getCurrentIsoWeekKey() ? "all-time" : timeframe;
      if (targetFrame !== timeframe) {
        setTimeframe(targetFrame);
      }
      await loadData(true, targetFrame);
      return true;
    }
    if (res.error) setActionError(res.error);
    return false;
  };

  const handlePostRunning = async (): Promise<boolean> => {
    if (!onPostRunningBlock) return false;
    setActionError(null);
    const res = await onPostRunningBlock();
    if (res.ok) {
      const targetFrame =
        res.weekKey && res.weekKey !== getCurrentIsoWeekKey() ? "all-time" : timeframe;
      if (targetFrame !== timeframe) {
        setTimeframe(targetFrame);
      }
      await loadData(true, targetFrame);
      return true;
    }
    if (res.error) setActionError(res.error);
    return false;
  };

  const latestEligibleLog = findLatestPostableStudyLog(logs);
  const canPostRunning = activeRunningSeconds >= 60 && Boolean(onPostRunningBlock);

  return (
    <StudioDialog
      open={open}
      onClose={onClose}
      title="Account Sync & Focus Leaderboard"
      subtitle="Free-tier friendly cloud sync (zero polling, 1 read on login). Media & fonts stay in your browser."
    >
      <div className="space-y-5 text-xs">
        {/* Community Usage Counter */}
        <div className="grid gap-2.5 sm:grid-cols-3">
          <div className="studio-paper-card rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] opacity-65">
              Registered Learners
            </p>
            <p className="studio-digit mt-1 text-2xl font-bold text-[var(--st-ink)]">
              {communityStats.uniqueUsers}
            </p>
          </div>
          <div className="studio-paper-card rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] opacity-65">
              Sessions Logged
            </p>
            <p className="studio-digit mt-1 text-2xl font-bold text-[var(--st-secondary)]">
              {communityStats.totalSessions}
            </p>
          </div>
          <div className="studio-paper-card rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] opacity-65">
              Self-Reported Hours
            </p>
            <p className="studio-digit mt-1 text-2xl font-bold text-[var(--st-accent)]">
              {(communityStats.totalMinutes / 60).toFixed(1)}h
            </p>
          </div>
        </div>

        {/* Account Auth & Low-Load Cloud Sync Card */}
        <div className="studio-paper-card rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-4">
          {!user ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-md space-y-1">
                <p className="text-sm font-semibold text-[var(--st-ink)]">
                  Save your workspace &amp; unlock the Leaderboard
                </p>
                <p className="leading-relaxed opacity-80">
                  Sign in with Google to sync your layout, tasks, quotes, and study streaks across devices and post completed blocks to the community board.
                </p>
                {authError && (
                  <p className="mt-1 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-[11px] text-rose-200">
                    {authError}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleGoogleLogin()}
                className="studio-btn studio-btn-primary shrink-0 px-4 text-xs disabled:opacity-50"
              >
                {authBusy ? "Connecting..." : "Sign in with Google"}
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName}
                      width={36}
                      height={36}
                      className="h-9 w-9 rounded-full border border-white/20 object-cover"
                    />
                  ) : (
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--st-accent)] font-bold text-[var(--st-on-accent)]">
                      {user.displayName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-[var(--st-ink)]">
                      {user.displayName}
                    </p>
                    <p className="flex items-center gap-1.5 text-[11px] opacity-75">
                      <CloudSyncIcon className="h-3.5 w-3.5 text-[var(--st-secondary)]" />
                      <span>
                        {syncStatus === "syncing"
                          ? "Syncing state..."
                          : syncStatus === "synced"
                          ? lastSyncedAtMs
                            ? `Cloud synced (${new Date(lastSyncedAtMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})`
                            : "Cloud synced"
                          : syncStatus === "error"
                          ? getQuotaPauseRemainingMinutes() > 0
                            ? `Local offline mode (database quota cooldown: ${getQuotaPauseRemainingMinutes()}m)`
                            : "Local backup active (cloud retry ready)"
                          : "Changes buffered locally (auto-syncs calmly)"}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <ActionProgressButton
                    idleContent="Sync Now"
                    workingContent="Syncing..."
                    doneContent="Synced ✓"
                    disabled={syncStatus === "syncing"}
                    onAction={onSyncNow}
                    className="studio-btn !min-h-8 px-3 text-xs disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="studio-btn !min-h-8 text-xs opacity-85"
                  >
                    Sign Out
                  </button>
                </div>
              </div>

              <div className="space-y-3 border-t border-[var(--st-border)] pt-3">
                {/* Discord-Style Leaderboard Profile Card Customizer */}
                {hydrationMetrics && (
                  <div className="studio-paper-card overflow-hidden rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)]">
                    <div
                      className="relative h-24 w-full overflow-hidden"
                      style={{
                        background:
                          "linear-gradient(125deg, var(--st-card-well) 0%, var(--st-surface) 50%, var(--st-card-well) 100%)",
                      }}
                    >
                      {hydrationMetrics.bannerId !== "none" && (
                        <img
                          src={getProfileBannerSrc(hydrationMetrics.bannerId)}
                          alt=""
                          aria-hidden="true"
                          className="h-full w-full object-cover opacity-90"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          background:
                            "linear-gradient(to top, var(--st-surface-paper) 0%, transparent 72%)",
                        }}
                      />
                      <div className="absolute right-3 top-2.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCustomizeOpen((c) => !c)}
                          className="rounded-full border border-white/25 bg-black/55 px-3 py-1 text-[10px] font-bold text-white backdrop-blur-sm transition hover:bg-black/75"
                        >
                          {customizeOpen ? "Close Card Editor" : "Customize Card"}
                        </button>
                      </div>
                    </div>

                    <div className="relative flex flex-wrap items-end justify-between gap-3 px-4 pb-3 pt-1">
                      <div className="flex items-end gap-3">
                        <div className="-mt-9">
                          <FramedSpiritAvatar
                            photoUrl={user.photoURL}
                            fallbackSpiritId={hydrationMetrics.activeSpirit.id}
                            frameId={hydrationMetrics.avatarFrameId}
                            displayName={user.displayName}
                            size={66}
                          />
                        </div>
                        <div className="min-w-0 pb-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-bold text-[var(--st-ink)]">
                              {user.displayName}
                            </p>
                            <span className="rounded-full border border-[var(--st-accent)]/40 bg-[var(--st-accent)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--st-accent)]">
                              Lv.{hydrationMetrics.spiritLevel} Spirit
                            </span>
                            {hydrationMetrics.hydrationStreakDays > 0 && (
                              <span className="rounded-full border border-[var(--st-border)] bg-[var(--st-chip-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--st-secondary)]">
                                {hydrationMetrics.hydrationStreakDays}d water streak
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] opacity-75">
                            {hydrationMetrics.activeSpirit.name} · {hydrationMetrics.unlockedSpiritIds.length}/8 sets unlocked ({hydrationMetrics.totalDewXp} Dew XP)
                          </p>
                        </div>
                      </div>

                      <WatercolorChibiSprite
                        spiritId={hydrationMetrics.activeSpirit.id}
                        vitality={hydrationMetrics.vitality}
                        size={52}
                      />
                    </div>

                    {onUpdateProfileCosmetics && (
                      <div
                        className={`kx-accordion ${customizeOpen ? "is-open" : ""}`}
                        aria-hidden={!customizeOpen}
                      >
                        <div className="kx-accordion-inner">
                          <div className="space-y-3 border-t border-[var(--st-border)] bg-[var(--st-card-well)] p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <SlidingTabGroup<"bundles" | "spirit" | "frame" | "banner">
                                ariaLabel="Cosmetic category"
                                activeId={cosmeticTab}
                                onChange={setCosmeticTab}
                                buttonClassName="rounded-full px-2.5 py-1 text-[10px] font-semibold"
                                items={[
                                  { id: "bundles", label: "Full Sets" },
                                  { id: "spirit", label: "Spirit" },
                                  { id: "frame", label: "Avatar Frame" },
                                  { id: "banner", label: "Banner" },
                                ]}
                              />
                              {syncStatus === "syncing" && (
                                <span className="text-[10px] text-[var(--st-accent)]">
                                  Syncing card look...
                                </span>
                              )}
                            </div>

                        {cosmeticTab === "bundles" && (
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {WATER_SPIRIT_CATALOG.map((spec) => {
                              const unlocked = hydrationMetrics.unlockedSpiritIds.includes(spec.id);
                              const isEquipped =
                                hydrationMetrics.activeSpirit.id === spec.id &&
                                hydrationMetrics.avatarFrameId === spec.id &&
                                hydrationMetrics.bannerId === spec.id;
                              return (
                                <button
                                  key={spec.id}
                                  type="button"
                                  disabled={!unlocked}
                                  onClick={() => {
                                    setActionError(null);
                                    void onUpdateProfileCosmetics({
                                      activeSpiritId: spec.id,
                                      avatarFrameId: spec.id,
                                      bannerId: spec.id,
                                      profileEffectId: "none",
                                    });
                                  }}
                                  title={
                                    unlocked
                                      ? `Equip ${spec.name} Spirit, ${spec.frameName} & ${spec.bannerName}`
                                      : `Complete ${spec.unlockGoalsNeeded} daily water goals to unlock ${spec.name} Set`
                                  }
                                  className={`flex flex-col items-center rounded-xl border p-2 text-center transition ${
                                    isEquipped
                                      ? "border-[var(--st-accent)] bg-[var(--st-accent)]/15 ring-1 ring-[var(--st-accent)]/50"
                                      : unlocked
                                      ? "border-[var(--st-border)] bg-[var(--st-card-well)] hover:border-[var(--st-accent)]"
                                      : "border-[var(--st-border)] bg-[var(--st-card-well)] opacity-50"
                                  }`}
                                >
                                  <FramedSpiritAvatar
                                    fallbackSpiritId={spec.id}
                                    frameId={spec.id}
                                    size={46}
                                  />
                                  <span className="mt-1 w-full truncate text-[10px] font-bold">
                                    {spec.name}
                                  </span>
                                  <span className="text-[9px] opacity-70">
                                    {unlocked ? (isEquipped ? "Equipped" : "Equip Set") : `${spec.unlockGoalsNeeded}G Goal`}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {cosmeticTab === "spirit" && (
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {WATER_SPIRIT_CATALOG.map((spec) => {
                              const unlocked = hydrationMetrics.unlockedSpiritIds.includes(spec.id);
                              const isEquipped = hydrationMetrics.activeSpirit.id === spec.id;
                              return (
                                <button
                                  key={spec.id}
                                  type="button"
                                  disabled={!unlocked}
                                  onClick={() => {
                                    setActionError(null);
                                    void onUpdateProfileCosmetics({ activeSpiritId: spec.id });
                                  }}
                                  title={
                                    unlocked
                                      ? `Select ${spec.name}`
                                      : `Complete ${spec.unlockGoalsNeeded} daily water goals to unlock ${spec.name}`
                                  }
                                  className={`flex flex-col items-center rounded-xl border p-2 text-center transition ${
                                    isEquipped
                                      ? "border-[var(--st-accent)] bg-[var(--st-accent)]/15 ring-1 ring-[var(--st-accent)]/50"
                                      : unlocked
                                      ? "border-[var(--st-border)] bg-[var(--st-card-well)] hover:border-[var(--st-accent)]"
                                      : "border-[var(--st-border)] bg-[var(--st-card-well)] opacity-50"
                                  }`}
                                >
                                  <WatercolorChibiSprite
                                    spiritId={spec.id}
                                    vitality={hydrationMetrics.vitality}
                                    size={46}
                                    locked={!unlocked}
                                  />
                                  <span className="mt-1 w-full truncate text-[10px] font-bold">
                                    {spec.name}
                                  </span>
                                  <span className="text-[9px] opacity-70">
                                    {unlocked ? (isEquipped ? "Selected" : "Spirit") : `${spec.unlockGoalsNeeded}G Goal`}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {cosmeticTab === "frame" && (
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            <button
                              type="button"
                              onClick={() => {
                                setActionError(null);
                                void onUpdateProfileCosmetics({ avatarFrameId: "none" });
                              }}
                              className={`flex flex-col items-center rounded-xl border p-2 text-center transition ${
                                hydrationMetrics.avatarFrameId === "none"
                                  ? "border-[var(--st-accent)] bg-[var(--st-accent)]/15 ring-1 ring-[var(--st-accent)]/50"
                                  : "border-[var(--st-border)] bg-[var(--st-card-well)] hover:border-[var(--st-accent)]"
                              }`}
                            >
                              <FramedSpiritAvatar
                                photoUrl={user.photoURL}
                                fallbackSpiritId={hydrationMetrics.activeSpirit.id}
                                frameId="none"
                                displayName={user.displayName}
                                size={44}
                              />
                              <span className="mt-1 w-full truncate text-[10px] font-bold">
                                None / Minimal
                              </span>
                              <span className="text-[9px] opacity-70">
                                {hydrationMetrics.avatarFrameId === "none" ? "Selected" : "Clean Ring"}
                              </span>
                            </button>
                            {WATER_SPIRIT_CATALOG.map((spec) => {
                              const unlocked = hydrationMetrics.unlockedSpiritIds.includes(spec.id);
                              const isEquipped = hydrationMetrics.avatarFrameId === spec.id;
                              return (
                                <button
                                  key={spec.id}
                                  type="button"
                                  disabled={!unlocked}
                                  onClick={() => {
                                    setActionError(null);
                                    void onUpdateProfileCosmetics({ avatarFrameId: spec.id });
                                  }}
                                  title={
                                    unlocked
                                      ? `Equip ${spec.frameName}`
                                      : `Complete ${spec.unlockGoalsNeeded} daily water goals to unlock ${spec.frameName}`
                                  }
                                  className={`flex flex-col items-center rounded-xl border p-2 text-center transition ${
                                    isEquipped
                                      ? "border-[var(--st-accent)] bg-[var(--st-accent)]/15 ring-1 ring-[var(--st-accent)]/50"
                                      : unlocked
                                      ? "border-[var(--st-border)] bg-[var(--st-card-well)] hover:border-[var(--st-accent)]"
                                      : "border-[var(--st-border)] bg-[var(--st-card-well)] opacity-50"
                                  }`}
                                >
                                  <FramedSpiritAvatar
                                    photoUrl={user.photoURL}
                                    fallbackSpiritId={spec.id}
                                    frameId={spec.id}
                                    displayName={user.displayName}
                                    size={44}
                                  />
                                  <span className="mt-1 w-full truncate text-[10px] font-bold">
                                    {spec.frameName}
                                  </span>
                                  <span className="text-[9px] opacity-70">
                                    {unlocked ? (isEquipped ? "Equipped" : "Frame") : `${spec.unlockGoalsNeeded}G Goal`}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {cosmeticTab === "banner" && (
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <button
                              type="button"
                              onClick={() => {
                                setActionError(null);
                                void onUpdateProfileCosmetics({ bannerId: "none" });
                              }}
                              className={`overflow-hidden rounded-xl border text-left transition ${
                                hydrationMetrics.bannerId === "none"
                                  ? "border-[var(--st-accent)] bg-[var(--st-accent)]/15 ring-1 ring-[var(--st-accent)]/50"
                                  : "border-[var(--st-border)] bg-[var(--st-card-well)] hover:border-[var(--st-accent)]"
                              }`}
                            >
                              <div
                                className="h-12 w-full"
                                style={{
                                  background:
                                    "linear-gradient(125deg, var(--st-card-well) 0%, var(--st-surface) 50%, var(--st-card-well) 100%)",
                                }}
                              />
                              <div className="flex items-center justify-between px-2.5 py-1.5">
                                <span className="truncate text-[10px] font-bold">None / Minimal</span>
                                <span className="text-[9px] opacity-70">
                                  {hydrationMetrics.bannerId === "none" ? "Equipped" : "Clean Paper"}
                                </span>
                              </div>
                            </button>
                            {WATER_SPIRIT_CATALOG.map((spec) => {
                              const unlocked = hydrationMetrics.unlockedSpiritIds.includes(spec.id);
                              const isEquipped = hydrationMetrics.bannerId === spec.id;
                              return (
                                <button
                                  key={spec.id}
                                  type="button"
                                  disabled={!unlocked}
                                  onClick={() => {
                                    setActionError(null);
                                    void onUpdateProfileCosmetics({ bannerId: spec.id });
                                  }}
                                  title={
                                    unlocked
                                      ? `Equip ${spec.bannerName}`
                                      : `Complete ${spec.unlockGoalsNeeded} daily water goals to unlock ${spec.bannerName}`
                                  }
                                  className={`overflow-hidden rounded-xl border text-left transition ${
                                    isEquipped
                                      ? "border-[var(--st-accent)] bg-[var(--st-accent)]/15 ring-1 ring-[var(--st-accent)]/50"
                                      : unlocked
                                      ? "border-[var(--st-border)] bg-[var(--st-card-well)] hover:border-[var(--st-accent)]"
                                      : "border-[var(--st-border)] bg-[var(--st-card-well)] opacity-50"
                                  }`}
                                >
                                  <div className="h-12 w-full overflow-hidden bg-[var(--st-surface)]">
                                    <img
                                      src={getProfileBannerSrc(spec.id)}
                                      alt={spec.bannerName}
                                      draggable={false}
                                      className={`h-full w-full object-cover ${
                                        unlocked ? "" : "grayscale"
                                      }`}
                                    />
                                  </div>
                                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                                    <span className="truncate text-[10px] font-bold">
                                      {spec.bannerName}
                                    </span>
                                    <span className="shrink-0 text-[9px] opacity-70">
                                      {unlocked ? (isEquipped ? "Equipped" : "Banner") : `${spec.unlockGoalsNeeded}G Goal`}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex cursor-pointer items-center gap-2.5 text-[11px] opacity-90">
                    <input
                      type="checkbox"
                      checked={shareToLeaderboard}
                      onChange={(e) => {
                        setActionError(null);
                        void onToggleShareToLeaderboard(e.target.checked).then((res) => {
                          if (!res.ok) {
                            setActionError(
                              res.error || "Could not update public leaderboard visibility."
                            );
                            return;
                          }
                          void loadData(true);
                        });
                      }}
                      className="h-4 w-4 accent-[var(--st-accent)]"
                    />
                    <span>
                      Opt in to share completed focus blocks (&gt;= 1 min) on the public Leaderboard (off by default)
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    {canPostRunning && (
                      <ActionProgressButton
                        idleContent={
                          <>
                            <TrophyIcon className="h-3.5 w-3.5 text-[var(--st-accent)]" />
                            <span>
                              {`Post Running (${Math.floor(activeRunningSeconds / 60)}m)`}
                            </span>
                          </>
                        }
                        workingContent="Posting..."
                        doneContent="Posted ✓"
                        onAction={handlePostRunning}
                        className="studio-btn studio-btn-primary !min-h-8 px-3 text-[11px] disabled:opacity-50"
                      />
                    )}
                    {latestEligibleLog && (
                      <ActionProgressButton
                        idleContent={
                          <>
                            <TrophyIcon className="h-3.5 w-3.5 text-[var(--st-accent)]" />
                            <span>
                              {`Post Latest (${Math.max(1, Math.round(latestEligibleLog.durationSeconds / 60))}m)`}
                            </span>
                          </>
                        }
                        workingContent="Posting..."
                        doneContent="Posted ✓"
                        onAction={handlePostLatest}
                        className="studio-btn !min-h-8 px-3 text-[11px] disabled:opacity-50"
                      />
                    )}
                    {!canPostRunning && !latestEligibleLog && (
                      <span className="rounded-full border border-[var(--st-border)] bg-[var(--st-chip-bg)] px-2.5 py-1 text-[10.5px] opacity-75">
                        Run timer 1m+ to unlock Post
                      </span>
                    )}
                  </div>
                </div>

                {actionError && (
                  <p className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-[11px] text-rose-200">
                    {actionError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--st-border)] pt-2.5 text-[11px] opacity-80">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link href="/privacy/" className="underline hover:text-[var(--st-accent)]">
                      Privacy &amp; Data Deletion Policy
                    </Link>
                    {onOpenFoodSupport && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenFoodSupport();
                        }}
                        className="font-medium text-[var(--st-secondary)] underline hover:text-[var(--st-accent)]"
                      >
                        Buy me some food
                      </button>
                    )}
                  </div>
                  <HoldToConfirmButton
                    idleLabel="Hold to Delete Cloud Data"
                    holdingLabel="Keep holding..."
                    confirmedLabel="Deleted"
                    holdMs={1150}
                    busy={deletingAccount}
                    onConfirm={() => {
                      setDeletingAccount(true);
                      setActionError(null);
                      void onDeleteAccount()
                        .then((res) => {
                          if (!res.ok) {
                            setActionError(
                              res.error || "Could not complete account deletion."
                            );
                          } else {
                            void loadData(true);
                          }
                        })
                        .finally(() => setDeletingAccount(false));
                    }}
                    className="!min-h-8 rounded-full border border-rose-400/50 bg-rose-500/15 px-3 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Leaderboard Section */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] opacity-80">
                <TrophyIcon className="h-4 w-4 text-[var(--st-accent)]" />
                <span>Community Focus Board</span>
              </h3>
              <p className="mt-0.5 text-[10px] opacity-60">
                {timeframe === "weekly"
                  ? `${getWeekResetCountdown()} · Self-reported timer blocks (daily-capped)`
                  : "Cumulative self-reported timer minutes (not proctored proof of study)"}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <SlidingTabGroup<LeaderboardTimeframe>
                ariaLabel="Leaderboard timeframe"
                activeId={timeframe}
                onChange={setTimeframe}
                buttonClassName="rounded-full px-2.5 py-1 text-[10px] font-semibold"
                items={[
                  { id: "weekly", label: "This Week" },
                  { id: "all-time", label: "All Time" },
                ]}
              />
              {user && (
                <button
                  type="button"
                  onClick={() => void loadData(true, timeframe)}
                  className="px-1.5 text-[11px] font-medium text-[var(--st-accent)] hover:underline"
                >
                  Refresh
                </button>
              )}
            </div>
          </div>

          {user && standingSummary && (
            <div className="studio-paper-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--st-accent)]/40 bg-[var(--st-accent)]/10 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <span className="studio-digit rounded-xl bg-[var(--st-accent)] px-2.5 py-1 text-xs font-bold text-[var(--st-on-accent)]">
                  {standingSummary.rank ? `#${standingSummary.rank}` : "Unranked"}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[var(--st-ink)]">Your Standing</span>
                    <span className="rounded-full border border-[var(--st-border)] bg-[var(--st-chip-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--st-secondary)]">
                      {standingSummary.league.label}
                    </span>
                    {standingSummary.streakDays > 0 && (
                      <span className="rounded-full border border-[var(--st-border)] bg-[var(--st-chip-bg)] px-2 py-0.5 text-[10px] opacity-85">
                        {standingSummary.streakDays}d streak
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] opacity-75">
                    {standingSummary.rank === 1
                      ? "Leading the board right now."
                      : standingSummary.aboveName
                      ? `${formatFocusMinutes(standingSummary.gapToAbove)} behind ${standingSummary.aboveName} for #${(standingSummary.rank ?? 2) - 1}`
                      : standingSummary.gapToTop25 > 0
                      ? `Log ${formatFocusMinutes(standingSummary.gapToTop25)} to enter Top 25`
                      : "Post a completed block above to enter rankings"}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="studio-digit text-sm font-bold text-[var(--st-ink)]">
                  {formatFocusMinutes(standingSummary.mins)}
                </p>
                <p className="text-[10px] opacity-65">
                  {timeframe === "weekly" ? "this week" : "lifetime"}
                </p>
              </div>
            </div>
          )}

          {!user ? (
            <div className="studio-paper-card rounded-2xl border border-dashed border-[var(--st-border)] bg-[var(--st-card-well)] px-4 py-8 text-center">
              <p className="text-sm font-semibold text-[var(--st-ink)]">
                Leaderboard locked
              </p>
              <p className="mx-auto mt-1 max-w-sm leading-relaxed opacity-75">
                Sign in with Google above to view weekly reset leagues, study streaks, and share your finished study sessions.
              </p>
            </div>
          ) : loadingBoard ? (
            <div className="space-y-2" aria-label="Loading leaderboard rankings">
              {[0, 1, 2].map((row) => (
                <div
                  key={row}
                  className="kx-skel-card h-16 w-full border border-[var(--st-border)] opacity-80"
                />
              ))}
            </div>
          ) : boardError ? (
            <div className="studio-paper-card flex flex-col items-center gap-2.5 rounded-2xl border border-rose-400/40 bg-rose-500/12 px-4 py-6 text-center">
              <p className="text-xs font-semibold text-rose-200">{boardError}</p>
              <button
                type="button"
                onClick={() => void loadData(true, timeframe)}
                className="studio-btn !min-h-8 px-3.5 text-[11px]"
              >
                Retry
              </button>
            </div>
          ) : entries.length === 0 ? (
            <div className="studio-paper-card flex flex-col items-center gap-3 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-4 py-7 text-center">
              <p className="opacity-80">
                {canPostRunning || latestEligibleLog
                  ? `No sessions posted for ${timeframe === "weekly" ? "this week" : "the board"} yet. Use ${canPostRunning ? "Post Running" : "Post Latest"} above to take #1.`
                  : `No sessions posted for ${timeframe === "weekly" ? "this week" : "the board"} yet. Run a focus timer for at least 1 minute, then post it above to take #1.`}
              </p>
              {timeframe === "weekly" && (
                <button
                  type="button"
                  onClick={() => setTimeframe("all-time")}
                  className="studio-btn !min-h-8 px-3.5 text-[11px]"
                >
                  Check All Time Rankings
                </button>
              )}
            </div>
          ) : (
            <div className="kx-handoff space-y-2">
              {entries.map((entry, idx) => {
                const isMe = entry.uid === user.uid;
                const safeAvatar = sanitizeAvatarUrl(entry.avatar);
                const minsShown =
                  timeframe === "weekly" ? entry.weeklyMinutes : entry.totalMinutes;
                const sessShown =
                  timeframe === "weekly" ? entry.weeklySessions : entry.sessionsCount;
                const rowLeague = getFocusLeagueBadge(entry.weeklyMinutes);
                const spiritId =
                  (isMe && hydrationMetrics
                    ? hydrationMetrics.activeSpirit.id
                    : entry.activeSpiritId) ?? "oak-dryad";
                const frameId =
                  (isMe && hydrationMetrics
                    ? hydrationMetrics.avatarFrameId
                    : entry.avatarFrameId) ?? "none";
                const bannerId =
                  (isMe && hydrationMetrics
                    ? hydrationMetrics.bannerId
                    : entry.bannerId) ?? "none";
                const spiritLevel =
                  (isMe && hydrationMetrics
                    ? hydrationMetrics.spiritLevel
                    : entry.spiritLevel) ?? 1;
                return (
                  <div
                    key={entry.uid}
                    className={`studio-paper-card relative overflow-hidden rounded-2xl border px-3.5 py-2.5 ${
                      isMe
                        ? "border-[var(--st-accent)]/75 bg-[var(--st-accent)]/12"
                        : "border-[var(--st-border)] bg-[var(--st-card-well)]"
                    }`}
                  >
                    {bannerId !== "none" && (
                      <>
                        <img
                          src={getProfileBannerSrc(bannerId)}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-48"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              "linear-gradient(90deg, var(--st-surface-paper) 0%, var(--st-surface) 52%, var(--st-surface-paper) 100%)",
                          }}
                        />
                      </>
                    )}

                    <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`studio-digit w-6 text-center text-sm font-bold ${
                            idx === 0
                              ? "text-[var(--st-accent)]"
                              : idx === 1
                              ? "opacity-90"
                              : idx === 2
                              ? "text-[var(--st-secondary)]"
                              : "opacity-70"
                          }`}
                        >
                          #{idx + 1}
                        </span>

                        <FramedSpiritAvatar
                          photoUrl={safeAvatar}
                          fallbackSpiritId={spiritId}
                          frameId={frameId}
                          displayName={entry.displayName}
                          size={44}
                        />

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate font-bold text-[var(--st-ink)]">
                              {entry.displayName}
                              {isMe ? " (You)" : ""}
                            </p>
                            <span className="rounded-full border border-[var(--st-border)] bg-[var(--st-chip-bg)] px-1.5 py-0.5 text-[9px] font-medium text-[var(--st-secondary)]">
                              {rowLeague.label}
                            </span>
                            <span className="rounded-full border border-[var(--st-accent)]/35 bg-[var(--st-accent)]/15 px-1.5 py-0.5 text-[9px] font-semibold text-[var(--st-accent)]">
                              Lv.{spiritLevel}
                            </span>
                            {entry.streakDays > 0 && (
                              <span className="text-[10px] opacity-75">
                                {entry.streakDays}d focus
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[11px] opacity-75">
                            Last: {entry.lastSubject} · {entry.lastMode} ({entry.lastSessionMinutes}m)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 text-right">
                        <div className="hidden sm:block">
                          <WatercolorChibiSprite
                            spiritId={spiritId}
                            vitality={(entry.hydrationStreakDays ?? 0) > 0 ? "blooming" : "hydrated"}
                            size={34}
                          />
                        </div>
                        <div>
                          <p className="studio-digit font-bold text-[var(--st-ink)]">
                            {formatFocusMinutes(minsShown)}
                          </p>
                          <p className="text-[10px] opacity-75">
                            {sessShown} {sessShown === 1 ? "session" : "sessions"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </StudioDialog>
  );
}
