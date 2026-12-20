"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  completeGoogleRedirect,
  isStudioAdminEmail,
  loadUserSession,
  loginWithGoogle,
  logoutUser,
  sanitizeAvatarUrl,
  saveUserSession,
  type LoungeUser,
} from "@/lib/lounge";
import {
  buildSyncStateSnapshot,
  computeFocusStreakDays,
  deleteAccountAndCloudData,
  ensureRegisteredLearnerMetric,
  fetchCloudStudioProfile,
  findLatestPostableStudyLog,
  getQuotaPauseRemainingMinutes,
  recordVerifiedStudioSession,
  removeLeaderboardEntry,
  saveCloudStudioProfile,
  trackStudioEvent,
  updateLeaderboardProfileCosmetics,
  type LeaderboardCosmeticPayload,
} from "@/lib/studio/cloudSync";
import {
  clearStoredCustomFont,
  deleteMediaAsset,
  getMediaAssetBlobUrl,
  hydrateStoredCustomFont,
  listMediaAssets,
  saveAndApplyCustomFont,
  saveMediaAsset,
} from "@/lib/studio/mediaDb";
import {
  isMobileStage,
  normalizedCenterToPixels,
  recoverOffscreenWidgets,
  type StageDimensions,
} from "@/lib/studio/canvasCoords";
import {
  DEFAULT_WIDGETS,
  INITIAL_STUDIO_STATE,
  QUICK_SCENE_PRESETS,
} from "@/lib/studio/presets";
import { soundEngine } from "@/lib/studio/soundEngine";
import { extractUncoveredIntervals } from "@/lib/studio/studyAccounting";
import {
  HEARTBEAT_WRITE_INTERVAL_MS,
  readHeartbeatRecord,
  reconcileTimersWithHeartbeat,
  writeHeartbeatRecord,
  type RecoveredPauseNotice,
} from "@/lib/studio/timerHeartbeat";
import {
  applyHydrationDelta,
  clampHydrationGoalMl,
  clampVesselSizeMl,
  computeHydrationMetrics,
  DEFAULT_HYDRATION_STATE,
  formatWaterVolume,
  getWaterSpiritSpec,
  type HydrationMetrics,
  isWaterSpiritId,
  reconcileHydrationGoalProgress,
  setTodayHydrationTargetMl,
} from "@/lib/studio/hydration";
import {
  calculateEarnedBreakSeconds,
  formatDurationClock,
  getLocalDateKey,
} from "@/lib/studio/studyScience";
import {
  foldExcessLogsIntoArchive,
  mergeStudioStates,
  normalizeAndMigrateWidgets,
  normalizeTimersMap,
  safeParseState,
  STUDIO_STORAGE_KEY,
  studioStorageKeyForUser,
} from "@/lib/studio/useStudioStoreHelpers";
import { resolveWidgetAppearance } from "@/lib/studio/widgetAppearance";
import {
  createTimerInstanceFromSettings,
  createUniqueWidgetId,
  createWidgetFromBlueprint,
  getPhaseDurationMsForSettings,
  WIDGET_BLUEPRINTS,
} from "@/lib/studio/widgetRegistry";
import type {
  BackgroundSettings,
  BatterySettings,
  ClockConfig,
  CompanionId,
  CosmeticThemeId,
  CustomFontMeta,
  FontChoiceId,
  HydrationLogEntry,
  HydrationShiftEvent,
  HydrationState,
  WaterSpiritId,
  MediaAssetMeta,
  SciencePlanState,
  SizePreset,
  SoundSettings,
  StudioPersistedState,
  StudioSceneSnapshot,
  StudioThemeId,
  StudySessionLog,
  TaskItem,
  TimerMode,
  TimerPhase,
  TimerRuntimeState,
  TimerSettings,
  WidgetAppearance,
  WidgetLayoutItem,
} from "@/types/studio";

export interface ToastBanner {
  id: string;
  title: string;
  message: string;
  kind: "info" | "celebrate" | "warning";
  spiritId?: WaterSpiritId;
}

export interface ComputedTimerMetrics {
  isCountUp: boolean;
  liveElapsedMs: number;
  remainingMs: number;
  progress: number;
  displaySeconds: number;
  earnedBreakSeconds: number;
}

function getPhaseDurationMs(
  settings: TimerSettings,
  phase: TimerPhase
): number {
  return getPhaseDurationMsForSettings(settings, phase);
}

export function computeTimerMetrics(
  settings: TimerSettings,
  runtime: TimerRuntimeState,
  nowMs: number
): ComputedTimerMetrics {
  const { phase, running, startedAtMs, accumulatedElapsedMs, targetDurationMs } = runtime;
  const mode = settings.mode;
  const liveElapsedMs =
    running && startedAtMs !== null
      ? accumulatedElapsedMs + Math.max(0, nowMs - startedAtMs)
      : accumulatedElapsedMs;
  const isCountUp = mode === "stopwatch" || (mode === "flowtime" && phase === "focus");
  const remainingMs = isCountUp ? 0 : Math.max(0, targetDurationMs - liveElapsedMs);
  const countUpLapMs = mode === "stopwatch" ? 60 * 1000 : 10 * 60 * 1000;
  const progress = isCountUp
    ? (liveElapsedMs % countUpLapMs) / countUpLapMs
    : targetDurationMs > 0
    ? Math.max(0, Math.min(1, remainingMs / targetDurationMs))
    : 0;
  const displaySeconds = isCountUp
    ? Math.floor(liveElapsedMs / 1000)
    : Math.ceil(remainingMs / 1000);
  const earnedBreakSeconds =
    mode === "flowtime" && phase === "focus"
      ? calculateEarnedBreakSeconds(Math.floor(liveElapsedMs / 1000), settings.flowtimeBreakRatio)
      : 0;
  return {
    isCountUp,
    liveElapsedMs,
    remainingMs,
    progress,
    displaySeconds,
    earnedBreakSeconds,
  };
}

interface LayoutHistorySnapshot {
  widgets: WidgetLayoutItem[];
  clockConfigs: ClockConfig[];
  timers: StudioPersistedState["timers"];
}

interface HydratedBlob {
  assetId: string;
  url: string;
  mimeType: string;
}

export function useStudioStore() {
  const [state, setState] = useState<StudioPersistedState>(INITIAL_STUDIO_STATE);
  const [booting, setBooting] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);
  const [filmMode, setFilmMode] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [toasts, setToasts] = useState<ToastBanner[]>([]);
  const [hydrationReminder, setHydrationReminder] = useState<{
    visible: boolean;
    reason: "break-window" | "focus-cap";
    focusMinutesSinceSip: number;
  } | null>(null);
  const [hydrationCelebrationSignal, setHydrationCelebrationSignal] = useState(0);
  const [hydrationShift, setHydrationShift] = useState<HydrationShiftEvent | null>(null);
  const hydrationShiftCounterRef = useRef(0);

  useEffect(() => {
    if (!hydrationShift) return;
    const id = window.setTimeout(() => {
      setHydrationShift((curr) => (curr?.id === hydrationShift.id ? null : curr));
    }, 2600);
    return () => window.clearTimeout(id);
  }, [hydrationShift]);
  const [recoveredPauseNotice, setRecoveredPauseNotice] =
    useState<RecoveredPauseNotice | null>(null);
  const [showRecallModal, setShowRecallModal] = useState(false);
  const [pendingRecallLog, setPendingRecallLog] = useState<{
    durationSeconds: number;
    mode: TimerMode;
    subject: string;
    startedAtMs?: number;
    endedAtMs?: number;
  } | null>(null);
  const [activeTimerId, setActiveTimerId] = useState<string>("timer");
  const [layoutHistoryCounts, setLayoutHistoryCounts] = useState({ past: 0, future: 0 });
  const layoutPastRef = useRef<LayoutHistorySnapshot[]>([]);
  const layoutFutureRef = useRef<LayoutHistorySnapshot[]>([]);

  const [user, setUser] = useState<LoungeUser | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [syncStatus, setSyncStatus] = useState<"local" | "syncing" | "synced" | "error">("local");
  const [lastSyncedAtMs, setLastSyncedAtMs] = useState<number | null>(null);
  const [shareToLeaderboard, setShareToLeaderboard] = useState(false);

  const [mediaAssets, setMediaAssets] = useState<MediaAssetMeta[]>([]);
  const [customFont, setCustomFont] = useState<CustomFontMeta | null>(null);
  const [bgBlob, setBgBlob] = useState<HydratedBlob | null>(null);
  const [companionBlob, setCompanionBlob] = useState<HydratedBlob | null>(null);
  const [audioBlob, setAudioBlob] = useState<HydratedBlob | null>(null);
  const [mediaBusy, setMediaBusy] = useState(false);

  const objectUrlsRef = useRef<{ bg?: string; companion?: string; audio?: string }>({});
  const customAudioRef = useRef<HTMLAudioElement | null>(null);
  const stateRef = useRef(state);
  const userRef = useRef(user);
  const shareToLeaderboardRef = useRef(shareToLeaderboard);
  const lastSyncedFingerprintRef = useRef<string>("");
  const hydratingCloudUidRef = useRef<string | null>(null);
  const cloudHydratedUidRef = useRef<string | null>(null);
  const cloudRevisionRef = useRef<number | null>(null);
  const authEpochRef = useRef<number>(0);
  const syncTimerRef = useRef<number | null>(null);
  const cosmeticSyncTimerRef = useRef<number | null>(null);
  const lastCloudCosmeticWriteMsRef = useRef<number>(0);
  const lastTickAliveMsRef = useRef<number>(0);
  const lastHbWriteMsRef = useRef<number>(0);
  const lastHydrationTickMsRef = useRef<number>(0);
  const hydrationFocusSecRef = useRef<number>(0);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    shareToLeaderboardRef.current = shareToLeaderboard;
  }, [shareToLeaderboard]);

  const activeBgUrl =
    state.background.kind === "uploaded-media" &&
    bgBlob?.assetId === state.background.uploadedAssetId
      ? bgBlob.url
      : null;
  const activeBgMime =
    state.background.kind === "uploaded-media" &&
    bgBlob?.assetId === state.background.uploadedAssetId
      ? bgBlob.mimeType
      : "";
  const activeCompanionUrl =
    companionBlob?.assetId === state.customCompanionAssetId
      ? companionBlob.url
      : null;
  const activeAudioUrl =
    audioBlob?.assetId === state.sound.customAudioAssetId
      ? audioBlob.url
      : null;

  const pushToast = useCallback(
    (
      title: string,
      message: string,
      kind: ToastBanner["kind"] = "info",
      spiritId?: WaterSpiritId
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, message, kind, spiritId }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 6500);
    },
    []
  );

  const announce = useCallback((text: string) => {
    setLiveAnnouncement(text);
    window.setTimeout(() => {
      setLiveAnnouncement((curr) => (curr === text ? "" : curr));
    }, 1200);
  }, []);

  const clearPendingSyncTimer = useCallback(() => {
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    if (cosmeticSyncTimerRef.current) {
      window.clearTimeout(cosmeticSyncTimerRef.current);
      cosmeticSyncTimerRef.current = null;
    }
  }, []);

  const hydrateUserCloud = useCallback(
    async (targetUser: LoungeUser) => {
      if (!targetUser?.uid || hydratingCloudUidRef.current === targetUser.uid) {
        return;
      }
      const epoch = authEpochRef.current;
      hydratingCloudUidRef.current = targetUser.uid;
      setSyncStatus("syncing");
      try {
        // Read only this UID's isolated local cache (never guest STUDIO_STORAGE_KEY into existing accounts).
        const uidKey = studioStorageKeyForUser(targetUser.uid);
        const uidLocalRaw = window.localStorage.getItem(uidKey);
        const uidLocalState = uidLocalRaw ? safeParseState(uidLocalRaw) : null;

        const lookup = await fetchCloudStudioProfile(targetUser.uid);
        // Abort cleanly if account changed or signed out while awaiting network.
        if (epoch !== authEpochRef.current || userRef.current?.uid !== targetUser.uid) {
          return;
        }

        if (lookup.status === "found") {
          const cloud = lookup.profile;
          const nextState = uidLocalState
            ? mergeStudioStates(cloud.state, uidLocalState)
            : cloud.state;
          const remoteFingerprint = buildSyncStateSnapshot(cloud.state).fingerprint;
          cloudRevisionRef.current = cloud.revision;
          cloudHydratedUidRef.current = targetUser.uid;
          lastSyncedFingerprintRef.current = remoteFingerprint;

          setState(nextState);
          setShareToLeaderboard(cloud.shareToLeaderboard);
          shareToLeaderboardRef.current = cloud.shareToLeaderboard;
          setSyncStatus("synced");
          setLastSyncedAtMs(cloud.updatedAtMs || Date.now());
          try {
            window.localStorage.setItem(uidKey, JSON.stringify(nextState));
          } catch {}
          void ensureRegisteredLearnerMetric(targetUser.uid);
        } else if (lookup.status === "missing") {
          // Brand new cloud account: preserve opt-out leaderboard default (`false`) and seed once.
          const seedState = uidLocalState ?? stateRef.current;
          setShareToLeaderboard(false);
          shareToLeaderboardRef.current = false;

          const seedResult = await saveCloudStudioProfile({
            uid: targetUser.uid,
            state: seedState,
            shareToLeaderboard: false,
            expectedRevision: null,
          });
          if (epoch !== authEpochRef.current || userRef.current?.uid !== targetUser.uid) {
            return;
          }

          if (seedResult.ok) {
            const committedState = seedResult.mergedState ?? seedState;
            cloudRevisionRef.current = seedResult.revision ?? 1;
            cloudHydratedUidRef.current = targetUser.uid;
            lastSyncedFingerprintRef.current =
              buildSyncStateSnapshot(committedState).fingerprint;
            if (seedResult.mergedState) {
              setState(seedResult.mergedState);
            }
            try {
              window.localStorage.setItem(uidKey, JSON.stringify(committedState));
            } catch {}
            setSyncStatus("synced");
            setLastSyncedAtMs(Date.now());
            void ensureRegisteredLearnerMetric(targetUser.uid);
          } else {
            setSyncStatus("error");
          }
        } else {
          // Offline, error, or quota pause: keep local UID cache active without enabling destructive cloud writes.
          if (uidLocalState) {
            setState(uidLocalState);
          }
          setSyncStatus("error");
        }
      } catch {
        if (epoch === authEpochRef.current) {
          setSyncStatus("error");
        }
      } finally {
        if (hydratingCloudUidRef.current === targetUser.uid) {
          hydratingCloudUidRef.current = null;
        }
      }
    },
    []
  );

  const flushCloudSync = useCallback(async (overrideState?: StudioPersistedState) => {
    const activeUser = userRef.current;
    const epoch = authEpochRef.current;
    // Never write to cloud until initial cloud hydration for this UID has succeeded.
    if (!activeUser?.uid || cloudHydratedUidRef.current !== activeUser.uid) {
      return false;
    }
    const targetState = overrideState ?? stateRef.current;
    const { fingerprint } = buildSyncStateSnapshot(targetState);
    if (fingerprint === lastSyncedFingerprintRef.current && !overrideState) {
      setSyncStatus("synced");
      return true;
    }
    setSyncStatus("syncing");
    const result = await saveCloudStudioProfile({
      uid: activeUser.uid,
      state: targetState,
      shareToLeaderboard: shareToLeaderboardRef.current,
      expectedRevision: cloudRevisionRef.current,
    });
    if (epoch !== authEpochRef.current || userRef.current?.uid !== activeUser.uid) {
      return false;
    }
    if (result.ok) {
      if (typeof result.revision === "number") {
        cloudRevisionRef.current = result.revision;
      }
      const committed = result.mergedState ?? targetState;
      const committedFingerprint = buildSyncStateSnapshot(committed).fingerprint;
      lastSyncedFingerprintRef.current = committedFingerprint;
      if (result.mergedState && committedFingerprint !== fingerprint) {
        setState(result.mergedState);
        try {
          window.localStorage.setItem(
            studioStorageKeyForUser(activeUser.uid),
            JSON.stringify(result.mergedState)
          );
        } catch {}
      }
      setSyncStatus("synced");
      setLastSyncedAtMs(Date.now());
      return true;
    } else {
      setSyncStatus("error");
      return false;
    }
  }, []);

  // Switch workspace isolation cleanly on account change or sign-out
  const applyAuthTransition = useCallback(
    (nextUser: LoungeUser | null) => {
      const prevUid = userRef.current?.uid ?? null;
      const nextUid = nextUser?.uid ?? null;
      if (prevUid === nextUid) {
        if (
          nextUser &&
          cloudHydratedUidRef.current !== nextUser.uid &&
          hydratingCloudUidRef.current !== nextUser.uid
        ) {
          void hydrateUserCloud(nextUser);
        }
        return;
      }
      authEpochRef.current += 1;
      clearPendingSyncTimer();
      cloudHydratedUidRef.current = null;
      cloudRevisionRef.current = null;
      hydratingCloudUidRef.current = null;
      lastSyncedFingerprintRef.current = "";
      userRef.current = nextUser;
      setUser(nextUser);
      setShareToLeaderboard(false);
      shareToLeaderboardRef.current = false;

      if (nextUser) {
        const uidKey = studioStorageKeyForUser(nextUser.uid);
        const uidRaw = window.localStorage.getItem(uidKey);
        if (uidRaw) {
          const parsedUid = safeParseState(uidRaw);
          const nowSwitch = Date.now();
          const recUid = reconcileTimersWithHeartbeat(
            parsedUid,
            readHeartbeatRecord(uidKey),
            nowSwitch,
            "boot"
          );
          if (recUid.changed) {
            try {
              window.localStorage.setItem(uidKey, JSON.stringify(recUid.state));
            } catch {}
          }
          setState(recUid.state);
          setRecoveredPauseNotice(recUid.notice);
          lastTickAliveMsRef.current = nowSwitch;
          lastHbWriteMsRef.current = nowSwitch;
        }
        void hydrateUserCloud(nextUser);
      } else {
        const guestRaw = window.localStorage.getItem(STUDIO_STORAGE_KEY);
        const parsedGuest = safeParseState(guestRaw);
        const nowSwitch = Date.now();
        const recGuest = reconcileTimersWithHeartbeat(
          parsedGuest,
          readHeartbeatRecord(STUDIO_STORAGE_KEY),
          nowSwitch,
          "boot"
        );
        if (recGuest.changed) {
          try {
            window.localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(recGuest.state));
          } catch {}
        }
        setState(recGuest.state);
        setRecoveredPauseNotice(recGuest.notice);
        lastTickAliveMsRef.current = nowSwitch;
        lastHbWriteMsRef.current = nowSwitch;
        setSyncStatus("local");
      }
    },
    [clearPendingSyncTimer, hydrateUserCloud]
  );

  // Initial hydration from localStorage + IndexedDB + Auth restore (zero polling)
  useEffect(() => {
    let cancelled = false;
    let unsubAuth: (() => void) | undefined;

    async function hydrate() {
      try {
        const savedUser = loadUserSession();
        const bootKey = savedUser
          ? studioStorageKeyForUser(savedUser.uid)
          : STUDIO_STORAGE_KEY;
        const storedRaw = window.localStorage.getItem(bootKey);
        const parsedRestored = safeParseState(storedRaw);
        const bootNow = Date.now();
        const bootRec = reconcileTimersWithHeartbeat(
          parsedRestored,
          readHeartbeatRecord(bootKey),
          bootNow,
          "boot"
        );
        const restored = bootRec.state;
        if (bootRec.changed) {
          try {
            window.localStorage.setItem(bootKey, JSON.stringify(restored));
          } catch {}
        }
        const stillRunning = Object.values(restored.timers).some((t) => t.runtime.running);
        writeHeartbeatRecord(
          bootKey,
          stillRunning ? { lastAliveAtMs: bootNow, closedAtMs: null, frozenAtMs: null } : null
        );
        lastTickAliveMsRef.current = bootNow;
        lastHbWriteMsRef.current = bootNow;
        const [assets, fontMeta] = await Promise.all([
          listMediaAssets().catch(() => [] as MediaAssetMeta[]),
          hydrateStoredCustomFont().catch(() => null),
        ]);
        if (cancelled) return;
        setState(restored);
        if (bootRec.notice) {
          setRecoveredPauseNotice(bootRec.notice);
        }
        setMediaAssets(assets);
        setCustomFont(fontMeta);
        if (savedUser) {
          userRef.current = savedUser;
          setUser(savedUser);
        }
        setNowMs(Date.now());
        setBooting(false);
        setHydrated(true);

        void trackStudioEvent("studio_visit");

        if (savedUser) {
          void hydrateUserCloud(savedUser);
        }

        const redir = await completeGoogleRedirect();
        if (!cancelled && redir.user) {
          void trackStudioEvent("studio_signin");
          applyAuthTransition(redir.user);
        }

        const [{ auth }, { onAuthStateChanged }] = await Promise.all([
          import("@/lib/firebase"),
          import("firebase/auth"),
        ]);
        if (cancelled) return;
        unsubAuth = onAuthStateChanged(auth, (fbUser) => {
          if (cancelled) return;
          if (fbUser) {
            const mapped: LoungeUser = {
              uid: fbUser.uid,
              displayName: fbUser.displayName || "Google User",
              email: fbUser.email,
              photoURL: sanitizeAvatarUrl(fbUser.photoURL) ?? null,
            };
            saveUserSession(mapped);
            applyAuthTransition(mapped);
          } else if (userRef.current) {
            applyAuthTransition(null);
          }
        });
      } catch (err) {
        if (cancelled) return;
        setBootError(
          err instanceof Error
            ? err.message
            : "Could not restore your studio configuration."
        );
        setBooting(false);
        setHydrated(true);
      }
    }

    const onExternalUserChange = (e: Event) => {
      const next = (e as CustomEvent<LoungeUser | null>).detail ?? null;
      applyAuthTransition(next);
    };
    window.addEventListener("pk_lounge_user_changed", onExternalUserChange);

    void hydrate();
    return () => {
      cancelled = true;
      window.removeEventListener("pk_lounge_user_changed", onExternalUserChange);
      unsubAuth?.();
    };
  }, [applyAuthTransition, hydrateUserCloud]);

  // Persist lightweight JSON state locally + schedule low-frequency cloud save (30s debounce)
  useEffect(() => {
    if (!hydrated) return;
    const key = studioStorageKeyForUser(user?.uid);
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Binary assets live in IndexedDB
    }

    if (!user?.uid || cloudHydratedUidRef.current !== user.uid) return;
    const { fingerprint } = buildSyncStateSnapshot(state);
    if (fingerprint === lastSyncedFingerprintRef.current) return;

    clearPendingSyncTimer();
    syncTimerRef.current = window.setTimeout(() => {
      void flushCloudSync();
    }, 30_000);

    return () => {
      clearPendingSyncTimer();
    };
  }, [state, hydrated, user, flushCloudSync, clearPendingSyncTimer]);

  const checkInSessionWakeGap = useCallback((checkNowMs: number): boolean => {
    const curr = stateRef.current;
    const anyRunning = Object.values(curr.timers).some((t) => t.runtime.running);
    if (!anyRunning || lastTickAliveMsRef.current <= 0) {
      return false;
    }
    const rec = reconcileTimersWithHeartbeat(
      curr,
      null,
      checkNowMs,
      "wake",
      lastTickAliveMsRef.current
    );
    if (!rec.changed) return false;
    stateRef.current = rec.state;
    setState(rec.state);
    if (rec.notice) {
      setRecoveredPauseNotice(rec.notice);
    }
    const key = studioStorageKeyForUser(userRef.current?.uid);
    writeHeartbeatRecord(key, null);
    lastTickAliveMsRef.current = checkNowMs;
    lastHbWriteMsRef.current = checkNowMs;
    return true;
  }, []);

  // Refresh live clock on tab wake/focus, persist lifecycle closes cleanly, and pause stale OS sleeps
  useEffect(() => {
    const activeKey = () => studioStorageKeyForUser(userRef.current?.uid);
    const hasRunning = () =>
      Object.values(stateRef.current.timers).some((t) => t.runtime.running);

    const onVisChange = () => {
      const now = Date.now();
      if (document.visibilityState === "hidden") {
        if (hasRunning()) {
          writeHeartbeatRecord(activeKey(), {
            lastAliveAtMs: lastTickAliveMsRef.current || now,
            closedAtMs: null,
            frozenAtMs: null,
          });
        }
        if (userRef.current) void flushCloudSync();
      } else {
        checkInSessionWakeGap(now);
        setNowMs(now);
      }
    };
    const onFocus = () => {
      const now = Date.now();
      checkInSessionWakeGap(now);
      setNowMs(now);
    };
    const onPageHide = () => {
      if (!hasRunning()) {
        writeHeartbeatRecord(activeKey(), null);
        return;
      }
      const now = Date.now();
      writeHeartbeatRecord(activeKey(), {
        lastAliveAtMs: lastTickAliveMsRef.current || now,
        closedAtMs: now,
        frozenAtMs: null,
      });
    };
    const onFreeze = () => {
      if (!hasRunning()) return;
      const key = activeKey();
      const existing = readHeartbeatRecord(key);
      // Do not downgrade an already recorded pagehide close (e.g., Chromium bfcache freeze right after pagehide).
      if (existing?.closedAtMs) return;
      const now = Date.now();
      writeHeartbeatRecord(key, {
        lastAliveAtMs: lastTickAliveMsRef.current || now,
        closedAtMs: null,
        frozenAtMs: now,
      });
    };
    const handleWakeOrPageShow = () => {
      const now = Date.now();
      const key = activeKey();
      const existingHb = readHeartbeatRecord(key);
      if (existingHb?.closedAtMs && hasRunning()) {
        const rec = reconcileTimersWithHeartbeat(stateRef.current, existingHb, now, "boot");
        if (rec.changed) {
          stateRef.current = rec.state;
          setState(rec.state);
          if (rec.notice) setRecoveredPauseNotice(rec.notice);
          writeHeartbeatRecord(key, null);
          lastTickAliveMsRef.current = now;
          lastHbWriteMsRef.current = now;
          setNowMs(now);
          return;
        }
      }
      if (!checkInSessionWakeGap(now) && hasRunning()) {
        lastTickAliveMsRef.current = now;
        lastHbWriteMsRef.current = now;
        writeHeartbeatRecord(key, {
          lastAliveAtMs: now,
          closedAtMs: null,
          frozenAtMs: null,
        });
      }
      setNowMs(now);
    };

    document.addEventListener("visibilitychange", onVisChange);
    document.addEventListener("freeze", onFreeze);
    document.addEventListener("resume", handleWakeOrPageShow);
    window.addEventListener("pageshow", handleWakeOrPageShow);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("beforeunload", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisChange);
      document.removeEventListener("freeze", onFreeze);
      document.removeEventListener("resume", handleWakeOrPageShow);
      window.removeEventListener("pageshow", handleWakeOrPageShow);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("beforeunload", onPageHide);
    };
  }, [flushCloudSync, checkInSessionWakeGap]);

  // Hydrate active background blob URL from IndexedDB asynchronously
  useEffect(() => {
    let cancelled = false;
    const assetId = state.background.uploadedAssetId;

    if (objectUrlsRef.current.bg) {
      URL.revokeObjectURL(objectUrlsRef.current.bg);
      objectUrlsRef.current.bg = undefined;
    }

    if (!assetId || state.background.kind !== "uploaded-media") {
      return;
    }

    void getMediaAssetBlobUrl(assetId)
      .then((res) => {
        if (cancelled) {
          if (res?.url) URL.revokeObjectURL(res.url);
          return;
        }
        if (res) {
          objectUrlsRef.current.bg = res.url;
          setBgBlob({ assetId, url: res.url, mimeType: res.mimeType });
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [state.background.uploadedAssetId, state.background.kind]);

  // Hydrate custom companion blob URL asynchronously
  useEffect(() => {
    let cancelled = false;
    const assetId = state.customCompanionAssetId;

    if (objectUrlsRef.current.companion) {
      URL.revokeObjectURL(objectUrlsRef.current.companion);
      objectUrlsRef.current.companion = undefined;
    }

    if (!assetId) {
      return;
    }

    void getMediaAssetBlobUrl(assetId)
      .then((res) => {
        if (cancelled) {
          if (res?.url) URL.revokeObjectURL(res.url);
          return;
        }
        if (res) {
          objectUrlsRef.current.companion = res.url;
          setCompanionBlob({ assetId, url: res.url, mimeType: res.mimeType });
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [state.customCompanionAssetId]);

  // Hydrate custom uploaded audio blob URL asynchronously
  useEffect(() => {
    let cancelled = false;
    const assetId = state.sound.customAudioAssetId;

    if (objectUrlsRef.current.audio) {
      URL.revokeObjectURL(objectUrlsRef.current.audio);
      objectUrlsRef.current.audio = undefined;
    }

    if (!assetId) {
      return;
    }

    void getMediaAssetBlobUrl(assetId)
      .then((res) => {
        if (cancelled) {
          if (res?.url) URL.revokeObjectURL(res.url);
          return;
        }
        if (res) {
          objectUrlsRef.current.audio = res.url;
          setAudioBlob({ assetId, url: res.url, mimeType: res.mimeType });
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [state.sound.customAudioAssetId]);

  // Sync procedural Web Audio soundscape channels
  useEffect(() => {
    if (booting) return;
    soundEngine.sync(
      state.sound.channels,
      state.sound.masterVolume,
      state.sound.muted
    );
  }, [state.sound.channels, state.sound.masterVolume, state.sound.muted, booting]);

  // Sync custom uploaded <audio> playback
  useEffect(() => {
    if (!activeAudioUrl) {
      if (customAudioRef.current) {
        customAudioRef.current.pause();
      }
      return;
    }
    if (!customAudioRef.current) {
      customAudioRef.current = new Audio();
      customAudioRef.current.loop = true;
    }
    const audio = customAudioRef.current;
    if (audio.src !== activeAudioUrl) {
      audio.src = activeAudioUrl;
    }
    audio.volume = state.sound.muted
      ? 0
      : Math.max(
          0,
          Math.min(1, state.sound.customAudioVolume * state.sound.masterVolume)
        );

    if (state.sound.customAudioPlaying && !state.sound.muted) {
      void audio.play().catch(() => undefined);
    } else {
      audio.pause();
    }
  }, [
    activeAudioUrl,
    state.sound.customAudioPlaying,
    state.sound.customAudioVolume,
    state.sound.masterVolume,
    state.sound.muted,
  ]);

  // Cleanup audio & object URLs on unmount
  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      if (cosmeticSyncTimerRef.current) {
        window.clearTimeout(cosmeticSyncTimerRef.current);
        cosmeticSyncTimerRef.current = null;
      }
      if (urls.bg) URL.revokeObjectURL(urls.bg);
      if (urls.companion) URL.revokeObjectURL(urls.companion);
      if (urls.audio) URL.revokeObjectURL(urls.audio);
      if (customAudioRef.current) {
        customAudioRef.current.pause();
      }
    };
  }, []);

  const recordStudySession = useCallback(
    (
      durationSeconds: number,
      mode: TimerMode,
      recallNote?: string,
      zeigarnikHook?: string,
      subjectOverride?: string,
      customWindow?: { startedAt: number; endedAt: number }
    ) => {
      if (durationSeconds < 10) return;
      const windowEnd = customWindow?.endedAt ?? Date.now();
      const windowStart =
        customWindow?.startedAt ?? windowEnd - durationSeconds * 1000;

      // Protect against duplicate study credit when multiple timers run concurrently
      const uncovered = extractUncoveredIntervals(
        windowStart,
        windowEnd,
        stateRef.current.logs
      );
      if (uncovered.length === 0) {
        pushToast(
          "No Duplicate Credit",
          "Elapsed wall-clock time was already logged by an overlapping study block.",
          "info"
        );
        return;
      }

      const subjectLabel =
        subjectOverride || stateRef.current.science.currentSubject || "Focused Study";

      const newEntries: StudySessionLog[] = uncovered.map((seg, idx) => {
        const randSuffix = Math.random().toString(36).slice(2, 8);
        return {
          id: `log-${seg.endedAt}-${idx}-${randSuffix}`,
          dateKey: getLocalDateKey(new Date(seg.endedAt)),
          startedAt: seg.startedAt,
          endedAt: seg.endedAt,
          durationSeconds: seg.durationSeconds,
          mode,
          subject: subjectLabel,
          recallNote,
          zeigarnikHook,
        };
      });

      const creditedTotalSeconds = newEntries.reduce(
        (acc, e) => acc + e.durationSeconds,
        0
      );

      const folded = foldExcessLogsIntoArchive(
        [...stateRef.current.logs, ...newEntries],
        stateRef.current.dailyArchive,
        420
      );
      const nextState: StudioPersistedState = {
        ...stateRef.current,
        logs: folded.logs,
        dailyArchive: folded.dailyArchive,
        tasks: stateRef.current.tasks.map((t) =>
          t.id === stateRef.current.activeTaskId
            ? { ...t, completedPomos: t.completedPomos + 1 }
            : t
        ),
      };
      stateRef.current = nextState;
      setState(nextState);

      const sessionMinutes = Math.max(1, Math.round(creditedTotalSeconds / 60));
      void trackStudioEvent("studio_session_complete", {
        mode,
        minutes: sessionMinutes,
      });

      const activeUser = userRef.current;
      if (activeUser?.uid) {
        void flushCloudSync(nextState);
        const hydMetrics = computeHydrationMetrics(
          nextState.hydration ?? DEFAULT_HYDRATION_STATE,
          getLocalDateKey(new Date()),
          { unlockAll: isStudioAdminEmail(activeUser.email) }
        );
        const cosmetics: LeaderboardCosmeticPayload = {
          activeSpiritId: hydMetrics.activeSpirit.id,
          avatarFrameId: hydMetrics.avatarFrameId,
          bannerId: hydMetrics.bannerId,
          profileEffectId: hydMetrics.profileEffectId,
          spiritLevel: hydMetrics.spiritLevel,
          unlockedSpiritCount: hydMetrics.unlockedSpiritIds.length,
          hydrationStreakDays: hydMetrics.hydrationStreakDays,
        };
        for (const entry of newEntries) {
          if (entry.durationSeconds < 60) continue;
          void recordVerifiedStudioSession({
            user: activeUser,
            session: entry,
            shareToLeaderboard: shareToLeaderboardRef.current,
            streakDays: computeFocusStreakDays(nextState.logs, nextState.dailyArchive),
            cosmetics,
          }).then((res) => {
            if (res.ok && res.leaderboardUpdated) {
              try {
                window.localStorage.setItem(
                  `pk_studio_last_posted_${activeUser.uid}`,
                  entry.id
                );
              } catch {}
            } else if (!res.ok && getQuotaPauseRemainingMinutes() > 0) {
              pushToast(
                "Offline Local Mode",
                `Database quota cooldown active (${getQuotaPauseRemainingMinutes()}m). Session saved in browser.`,
                "warning"
              );
            } else if (!res.ok && shareToLeaderboardRef.current) {
              pushToast(
                "Leaderboard Upload Failed",
                res.error || "Session saved locally, but could not post to the leaderboard.",
                "warning"
              );
            }
          });
        }
      }
    },
    [flushCloudSync, pushToast]
  );

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      const nextUser = await loginWithGoogle();
      if (nextUser) {
        void trackStudioEvent("studio_signin");
        applyAuthTransition(nextUser);
        pushToast(
          "Signed In",
          `Syncing studio settings for ${nextUser.displayName}.`,
          "celebrate"
        );
      }
    } finally {
      setAuthBusy(false);
    }
  }, [applyAuthTransition, pushToast]);

  const signOutUser = useCallback(async () => {
    if (userRef.current?.uid && cloudHydratedUidRef.current === userRef.current.uid) {
      await flushCloudSync();
    }
    await logoutUser();
    applyAuthTransition(null);
    pushToast("Signed Out", "Switched back to local browser workspace.", "info");
  }, [applyAuthTransition, flushCloudSync, pushToast]);

  const toggleShareToLeaderboard = useCallback(
    async (next: boolean): Promise<{ ok: boolean; error?: string }> => {
      const activeUser = userRef.current;
      if (!activeUser?.uid) {
        setShareToLeaderboard(false);
        shareToLeaderboardRef.current = false;
        return { ok: false, error: "Sign in first to change leaderboard visibility." };
      }

      if (!next) {
        const removal = await removeLeaderboardEntry(activeUser.uid);
        if (!removal.ok) {
          pushToast(
            "Removal Failed",
            removal.error || "Could not remove your leaderboard row. Try again shortly.",
            "warning"
          );
          return removal;
        }
      }

      setShareToLeaderboard(next);
      shareToLeaderboardRef.current = next;

      if (cloudHydratedUidRef.current === activeUser.uid) {
        const saved = await saveCloudStudioProfile({
          uid: activeUser.uid,
          state: stateRef.current,
          shareToLeaderboard: next,
          expectedRevision: cloudRevisionRef.current,
        });
        if (saved.ok && typeof saved.revision === "number") {
          cloudRevisionRef.current = saved.revision;
        }
      }

      pushToast(
        next ? "Leaderboard Enabled" : "Leaderboard Private",
        next
          ? "Completed blocks (>= 1 min) will appear on the public leaderboard."
          : "Removed your public ranking entry.",
        "info"
      );
      return { ok: true };
    },
    [pushToast]
  );

  const postLatestToLeaderboard = useCallback(async (): Promise<{
    ok: boolean;
    weekKey?: string;
    error?: string;
  }> => {
    const activeUser = userRef.current;
    if (!activeUser?.uid) {
      return { ok: false, error: "Sign in first to post a study block." };
    }
    const eligible = findLatestPostableStudyLog(stateRef.current.logs);
    if (!eligible) {
      pushToast("No Session Yet", "Complete at least 1 minute of focus first.", "warning");
      return { ok: false, error: "Complete at least 1 minute of focus first." };
    }

    const hydMetrics = computeHydrationMetrics(
      stateRef.current.hydration ?? DEFAULT_HYDRATION_STATE,
      getLocalDateKey(new Date()),
      { unlockAll: isStudioAdminEmail(activeUser.email) }
    );
    const res = await recordVerifiedStudioSession({
      user: activeUser,
      session: eligible,
      shareToLeaderboard: true,
      allowLeaderboardClaimDoc: true,
      streakDays: computeFocusStreakDays(stateRef.current.logs, stateRef.current.dailyArchive),
      cosmetics: {
        activeSpiritId: hydMetrics.activeSpirit.id,
        avatarFrameId: hydMetrics.avatarFrameId,
        bannerId: hydMetrics.bannerId,
        profileEffectId: hydMetrics.profileEffectId,
        spiritLevel: hydMetrics.spiritLevel,
        unlockedSpiritCount: hydMetrics.unlockedSpiritIds.length,
        hydrationStreakDays: hydMetrics.hydrationStreakDays,
      },
    });

    if (res.ok && res.leaderboardUpdated) {
      lastCloudCosmeticWriteMsRef.current = Date.now();
      const mins = Math.max(1, Math.round(eligible.durationSeconds / 60));
      if (!shareToLeaderboardRef.current) {
        setShareToLeaderboard(true);
        shareToLeaderboardRef.current = true;
        if (cloudHydratedUidRef.current === activeUser.uid) {
          void saveCloudStudioProfile({
            uid: activeUser.uid,
            state: stateRef.current,
            shareToLeaderboard: true,
            expectedRevision: cloudRevisionRef.current,
          }).then((saved) => {
            if (saved.ok && typeof saved.revision === "number") {
              cloudRevisionRef.current = saved.revision;
            }
          });
        }
      }
      try {
        window.localStorage.setItem(`pk_studio_last_posted_${activeUser.uid}`, eligible.id);
      } catch {}
      pushToast("Posted to Leaderboard", `Shared ${mins}m (${eligible.subject}).`, "celebrate");
      return { ok: true, weekKey: res.weekKey };
    }

    const fallbackMsg = res.duplicate
      ? "Your latest focus session is already posted on the leaderboard."
      : res.error || "Could not post this session right now.";
    pushToast(
      res.duplicate ? "Already Posted" : "Post Blocked",
      fallbackMsg,
      res.duplicate ? "info" : "warning"
    );
    return { ok: false, error: fallbackMsg };
  }, [pushToast]);

  const postRunningTimerToLeaderboard = useCallback(async (): Promise<{
    ok: boolean;
    weekKey?: string;
    error?: string;
  }> => {
    const activeUser = userRef.current;
    if (!activeUser?.uid) {
      return { ok: false, error: "Sign in first to post a study block." };
    }
    const curr = stateRef.current;
    const activeInst = curr.timers?.[activeTimerId];
    if (activeInst && activeInst.countsTowardStudy === false) {
      return { ok: false, error: "Enable 'Study Log: On' under the timer to post this block." };
    }
    const settings = activeInst?.settings ?? curr.timerSettings;
    const rt = activeInst?.runtime ?? curr.runtime;
    if (rt.phase !== "focus") {
      return { ok: false, error: "Switch to a Focus phase to post study minutes." };
    }
    const now = Date.now();
    const liveMs = computeTimerMetrics(settings, rt, now).liveElapsedMs;
    if (liveMs < 60_000) {
      return { ok: false, error: "Run the timer for at least 1 minute first." };
    }
    const uncovered = extractUncoveredIntervals(now - liveMs, now, curr.logs);
    if (uncovered.length === 0) {
      return {
        ok: false,
        error: "Elapsed time is already logged. Click Post Latest to share it.",
      };
    }
    const seg = uncovered[uncovered.length - 1]!;
    const entry: StudySessionLog = {
      id: `log-${seg.endedAt}-run-${Math.random().toString(36).slice(2, 8)}`,
      dateKey: getLocalDateKey(new Date(seg.endedAt)),
      startedAt: seg.startedAt,
      endedAt: seg.endedAt,
      durationSeconds: seg.durationSeconds,
      mode: settings.mode,
      subject: activeInst?.subject || curr.science.currentSubject || "Focused Study",
    };

    const hydMetrics = computeHydrationMetrics(
      curr.hydration ?? DEFAULT_HYDRATION_STATE,
      getLocalDateKey(new Date()),
      { unlockAll: isStudioAdminEmail(activeUser.email) }
    );
    const folded = foldExcessLogsIntoArchive(
      [...curr.logs, entry],
      curr.dailyArchive,
      420
    );
    const nextState: StudioPersistedState = {
      ...curr,
      logs: folded.logs,
      dailyArchive: folded.dailyArchive,
    };
    stateRef.current = nextState;
    setState(nextState);
    if (cloudHydratedUidRef.current === activeUser.uid) {
      void flushCloudSync(nextState);
    }

    const res = await recordVerifiedStudioSession({
      user: activeUser,
      session: entry,
      shareToLeaderboard: true,
      allowLeaderboardClaimDoc: true,
      streakDays: computeFocusStreakDays(nextState.logs, nextState.dailyArchive),
      cosmetics: {
        activeSpiritId: hydMetrics.activeSpirit.id,
        avatarFrameId: hydMetrics.avatarFrameId,
        bannerId: hydMetrics.bannerId,
        profileEffectId: hydMetrics.profileEffectId,
        spiritLevel: hydMetrics.spiritLevel,
        unlockedSpiritCount: hydMetrics.unlockedSpiritIds.length,
        hydrationStreakDays: hydMetrics.hydrationStreakDays,
      },
    });
    if (res.ok && res.leaderboardUpdated) {
      lastCloudCosmeticWriteMsRef.current = Date.now();
      const mins = Math.max(1, Math.round(entry.durationSeconds / 60));
      if (!shareToLeaderboardRef.current) {
        setShareToLeaderboard(true);
        shareToLeaderboardRef.current = true;
      }
      pushToast("Posted Running Block", `Shared ${mins}m (${entry.subject}) without stopping your timer.`, "celebrate");
      return { ok: true, weekKey: res.weekKey };
    }
    const msg = res.error || "Could not post running block right now.";
    pushToast("Post Blocked", msg, "warning");
    return { ok: false, error: msg };
  }, [activeTimerId, flushCloudSync, pushToast]);

  const deleteAccountData = useCallback(async (): Promise<{
    ok: boolean;
    requiresRecentLogin?: boolean;
    error?: string;
  }> => {
    const activeUser = userRef.current;
    if (!activeUser?.uid) {
      return { ok: false, error: "Not signed in." };
    }
    const uid = activeUser.uid;
    authEpochRef.current += 1;
    clearPendingSyncTimer();

    const res = await deleteAccountAndCloudData(uid);
    if (res.ok || res.requiresRecentLogin) {
      try {
        window.localStorage.removeItem(studioStorageKeyForUser(uid));
        window.localStorage.removeItem(`pk_studio_last_posted_${uid}`);
      } catch {}
      await logoutUser().catch(() => undefined);
      applyAuthTransition(null);
      pushToast(
        res.ok ? "Account Deleted" : "Cloud Data Deleted",
        res.ok
          ? "Your account, profile, sessions, and leaderboard entry have been removed."
          : res.error || "Cloud records removed; sign in cleanly if deleting Auth login.",
        res.ok ? "info" : "warning"
      );
      return res;
    }

    pushToast(
      "Deletion Failed",
      res.error || "Could not delete cloud data right now.",
      "warning"
    );
    return res;
  }, [applyAuthTransition, clearPendingSyncTimer, pushToast]);

  const anyTimerRunning = useMemo(
    () =>
      Object.values(state.timers).some((t) => t.runtime.running) ||
      state.runtime.running,
    [state.timers, state.runtime.running]
  );

  // Shared drift-free interval driving live clocks, hourly marathon nudges, and all timer widgets
  useEffect(() => {
    const intervalMs = anyTimerRunning ? 100 : 1000;
    const id = window.setInterval(() => {
      const tickNow = Date.now();
      setNowMs(tickNow);

      const curr = stateRef.current;
      const entries = Object.values(curr.timers);
      if (entries.length === 0) return;

      if (anyTimerRunning) {
        if (checkInSessionWakeGap(tickNow)) {
          return;
        }
        lastTickAliveMsRef.current = tickNow;
        if (tickNow - lastHbWriteMsRef.current >= HEARTBEAT_WRITE_INTERVAL_MS) {
          lastHbWriteMsRef.current = tickNow;
          writeHeartbeatRecord(studioStorageKeyForUser(userRef.current?.uid), {
            lastAliveAtMs: tickNow,
            closedAtMs: null,
            frozenAtMs: null,
          });
        }
      } else {
        lastTickAliveMsRef.current = tickNow;
      }

      // Accumulate active focus time in a ref and flush to React state once per focus-minute (zero 10Hz storage churn)
      const anyStudyFocusRunning = entries.some(
        (item) =>
          item.runtime.running &&
          item.runtime.phase === "focus" &&
          item.countsTowardStudy
      );
      if (anyStudyFocusRunning) {
        const hyd = curr.hydration ?? DEFAULT_HYDRATION_STATE;
        if (lastHydrationTickMsRef.current === 0) {
          lastHydrationTickMsRef.current = tickNow;
          hydrationFocusSecRef.current = hyd.focusSecondsSinceLastSip || 0;
        }
        const deltaSec = Math.min(2.5, Math.max(0, (tickNow - lastHydrationTickMsRef.current) / 1000));
        lastHydrationTickMsRef.current = tickNow;
        if (deltaSec > 0) {
          const prevSec = hydrationFocusSecRef.current;
          const nextFocusSec = prevSec + deltaSec;
          hydrationFocusSecRef.current = nextFocusSec;

          const onlyScheduledPomodoroFocus =
            entries.some(
              (item) =>
                item.runtime.running &&
                item.runtime.phase === "focus" &&
                item.countsTowardStudy &&
                item.settings.mode === "pomodoro"
            ) &&
            !entries.some(
              (item) =>
                item.runtime.running &&
                item.runtime.phase === "focus" &&
                item.countsTowardStudy &&
                item.settings.mode !== "pomodoro"
            );

          const intervalSec = Math.max(15, hyd.intervalMinutes || 45) * 60;
          const snoozed = Boolean(hyd.snoozedUntilMs && tickNow < hyd.snoozedUntilMs);
          const cooledDown =
            !hyd.lastReminderAtMs ||
            tickNow - hyd.lastReminderAtMs >= Math.max(20, hyd.intervalMinutes || 45) * 60_000;
          const shouldCapNudge =
            !onlyScheduledPomodoroFocus &&
            hyd.remindersEnabled &&
            !snoozed &&
            cooledDown &&
            nextFocusSec >= intervalSec;
          const crossedMinuteBoundary =
            Math.floor(nextFocusSec / 60) > Math.floor((hyd.focusSecondsSinceLastSip || 0) / 60);

          if (shouldCapNudge || crossedMinuteBoundary) {
            const roundedSec = Math.floor(nextFocusSec);
            setState((prev) => {
              const pHyd = prev.hydration ?? DEFAULT_HYDRATION_STATE;
              return {
                ...prev,
                hydration: {
                  ...pHyd,
                  focusSecondsSinceLastSip: roundedSec,
                  lastReminderAtMs: shouldCapNudge ? tickNow : pHyd.lastReminderAtMs,
                },
              };
            });
          }

          if (shouldCapNudge) {
            const mins = Math.max(25, Math.round(nextFocusSec / 60));
            setHydrationReminder({
              visible: true,
              reason: "focus-cap",
              focusMinutesSinceSip: mins,
            });
            if (hyd.chimeOnReminder) {
              soundEngine.playWaterDrop(
                curr.sound.masterVolume,
                curr.sound.muted,
                "nudge"
              );
            }
            announce(`Hydration check: ${mins} active minutes since your last sip.`);
          }
        }
      } else {
        lastHydrationTickMsRef.current = 0;
      }

      for (const t of entries) {
        if (!t.runtime.running || t.runtime.startedAtMs === null) continue;

        const liveElapsedMs =
          t.runtime.accumulatedElapsedMs +
          Math.max(0, tickNow - t.runtime.startedAtMs);

        // Hourly marathon water/posture chime per timer
        if (
          t.runtime.phase === "focus" &&
          t.settings.hourlyCheckpointNudge
        ) {
          const elapsedHours = Math.floor(liveElapsedMs / 3600000);
          if (elapsedHours > t.runtime.lastCheckpointHour && elapsedHours > 0) {
            setState((prev) => {
              const target = prev.timers[t.id];
              if (!target) return prev;
              const nextRuntime = {
                ...target.runtime,
                lastCheckpointHour: elapsedHours,
              };
              return {
                ...prev,
                timers: {
                  ...prev.timers,
                  [t.id]: { ...target, runtime: nextRuntime },
                },
                ...(t.id === "timer" ? { runtime: nextRuntime } : {}),
              };
            });
            soundEngine.playChime(
              curr.sound.chime,
              curr.sound.masterVolume,
              curr.sound.muted
            );
            pushToast(
              `${t.subject || "Timer"}: Hour ${elapsedHours}`,
              "Quick water sip and shoulder roll without pausing your clock.",
              "celebrate"
            );
          }
        }

        const mode = t.settings.mode;
        const isCountUp =
          mode === "stopwatch" ||
          (mode === "flowtime" && t.runtime.phase === "focus");

        if (
          !isCountUp &&
          t.runtime.targetDurationMs > 0 &&
          liveElapsedMs >= t.runtime.targetDurationMs
        ) {
          soundEngine.playChime(
            curr.sound.chime,
            curr.sound.masterVolume,
            curr.sound.muted
          );

          const finishedPhase = t.runtime.phase;
          const durationSecs = Math.round(t.runtime.targetDurationMs / 1000);
          const windowEnd = tickNow;
          const windowStart = windowEnd - durationSecs * 1000;

          if (finishedPhase === "focus") {
            if (t.countsTowardStudy && durationSecs >= 60) {
              if (curr.science.promptRecallOnComplete && t.id === "timer") {
                setPendingRecallLog({
                  durationSeconds: durationSecs,
                  mode,
                  subject: t.subject || curr.science.currentSubject || "Focused Study",
                  startedAtMs: windowStart,
                  endedAtMs: windowEnd,
                });
                setShowRecallModal(true);
              } else {
                recordStudySession(
                  durationSecs,
                  mode,
                  undefined,
                  undefined,
                  t.subject || "Focused Study",
                  { startedAt: windowStart, endedAt: windowEnd }
                );
              }
            }

            if (mode === "pomodoro") {
              const isLongBreak =
                t.runtime.pomodoroCycle %
                  Math.max(1, t.settings.pomodoroLongBreakEvery) ===
                0;
              const nextPhase: TimerPhase = isLongBreak
                ? "long-break"
                : "short-break";
              const nextDuration = getPhaseDurationMs(t.settings, nextPhase);
              setState((prev) => {
                const target = prev.timers[t.id];
                if (!target) return prev;
                const nextRuntime: TimerRuntimeState = {
                  ...target.runtime,
                  phase: nextPhase,
                  running: target.settings.autoStartNext,
                  startedAtMs: target.settings.autoStartNext ? Date.now() : null,
                  accumulatedElapsedMs: 0,
                  targetDurationMs: nextDuration,
                };
                return {
                  ...prev,
                  timers: {
                    ...prev.timers,
                    [t.id]: { ...target, runtime: nextRuntime },
                  },
                  ...(t.id === "timer" ? { runtime: nextRuntime } : {}),
                };
              });
              pushToast(
                isLongBreak ? "Long Break Earned" : "Short Break Ready",
                t.countsTowardStudy
                  ? "Your companion is resting with you."
                  : "Countdown completed.",
                "celebrate"
              );
              const hyd = curr.hydration ?? DEFAULT_HYDRATION_STATE;
              const liveFocusSec = Math.max(
                hyd.focusSecondsSinceLastSip || 0,
                hydrationFocusSecRef.current
              );
              const snoozed = Boolean(hyd.snoozedUntilMs && tickNow < hyd.snoozedUntilMs);
              const minBreakFocusSec = Math.min(
                18 * 60,
                Math.max(10 * 60, Math.round(durationSecs * 0.75))
              );
              if (
                hyd.remindersEnabled &&
                !snoozed &&
                liveFocusSec >= minBreakFocusSec
              ) {
                const mins = Math.max(10, Math.round(liveFocusSec / 60));
                setState((prev) => ({
                  ...prev,
                  hydration: {
                    ...(prev.hydration ?? DEFAULT_HYDRATION_STATE),
                    lastReminderAtMs: tickNow,
                  },
                }));
                setHydrationReminder({
                  visible: true,
                  reason: "break-window",
                  focusMinutesSinceSip: mins,
                });
                if (hyd.chimeOnReminder) {
                  window.setTimeout(() => {
                    soundEngine.playWaterDrop(
                      stateRef.current.sound.masterVolume,
                      stateRef.current.sound.muted,
                      "nudge"
                    );
                  }, 700);
                }
              }
            } else {
              setState((prev) => {
                const target = prev.timers[t.id];
                if (!target) return prev;
                const nextRuntime: TimerRuntimeState = {
                  ...target.runtime,
                  running: false,
                  startedAtMs: null,
                  accumulatedElapsedMs: target.runtime.targetDurationMs,
                };
                return {
                  ...prev,
                  timers: {
                    ...prev.timers,
                    [t.id]: { ...target, runtime: nextRuntime },
                  },
                  ...(t.id === "timer" ? { runtime: nextRuntime } : {}),
                };
              });
              pushToast(
                `${t.subject || "Timer"} Complete`,
                t.countsTowardStudy
                  ? "Session completed and recorded."
                  : "Timer countdown finished.",
                "celebrate"
              );
            }
          } else {
            const nextCycle =
              mode === "pomodoro"
                ? t.runtime.pomodoroCycle + 1
                : t.runtime.pomodoroCycle;
            const nextDuration = getPhaseDurationMs(t.settings, "focus");
            setState((prev) => {
              const target = prev.timers[t.id];
              if (!target) return prev;
              const nextRuntime: TimerRuntimeState = {
                ...target.runtime,
                phase: "focus",
                running: target.settings.autoStartNext,
                startedAtMs: target.settings.autoStartNext ? Date.now() : null,
                accumulatedElapsedMs: 0,
                targetDurationMs: nextDuration,
                pomodoroCycle: nextCycle,
              };
              return {
                ...prev,
                timers: {
                  ...prev.timers,
                  [t.id]: { ...target, runtime: nextRuntime },
                },
                ...(t.id === "timer" ? { runtime: nextRuntime } : {}),
              };
            });
            pushToast(
              "Break Finished",
              "Dive smoothly into your next focus block.",
              "info"
            );
            setHydrationReminder((prev) =>
              prev?.reason === "break-window" ? null : prev
            );
          }
        }
      }
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [anyTimerRunning, checkInSessionWakeGap, pushToast, recordStudySession]);

  // Keep heartbeat presence aligned when starting or stopping timers cleanly (no interval churn)
  useEffect(() => {
    if (!hydrated) return;
    const key = studioStorageKeyForUser(user?.uid);
    if (!anyTimerRunning) {
      writeHeartbeatRecord(key, null);
      return;
    }
    const now = Date.now();
    lastTickAliveMsRef.current = now;
    lastHbWriteMsRef.current = now;
    writeHeartbeatRecord(key, {
      lastAliveAtMs: now,
      closedAtMs: null,
      frozenAtMs: null,
    });
  }, [hydrated, anyTimerRunning, user?.uid]);

  const primaryTimerConfig = useMemo(() => {
    return (
      state.timers[activeTimerId] ??
      state.timers.timer ??
      Object.values(state.timers)[0] ??
      createTimerInstanceFromSettings(
        "timer",
        state.timerSettings,
        state.science.currentSubject,
        true
      )
    );
  }, [state.timers, activeTimerId, state.timerSettings, state.science.currentSubject]);

  const timerMetrics = useMemo(
    () =>
      computeTimerMetrics(
        primaryTimerConfig.settings,
        primaryTimerConfig.runtime,
        nowMs
      ),
    [primaryTimerConfig.settings, primaryTimerConfig.runtime, nowMs]
  );

  const initialTitleRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (initialTitleRef.current === null) {
      initialTitleRef.current = document.title;
    }
    if (!hydrated) return;
    const baseTitle =
      initialTitleRef.current ||
      "Plomodoro: Online Pomodoro Timer, Flowtime & Hydration App";
    const runningTimer =
      (primaryTimerConfig.runtime.running ? primaryTimerConfig : null) ??
      Object.values(state.timers).find((t) => t.runtime.running);

    if (!runningTimer) {
      document.title = baseTitle;
      return;
    }

    const metrics = computeTimerMetrics(
      runningTimer.settings,
      runningTimer.runtime,
      nowMs
    );
    const parts = formatDurationClock(metrics.displaySeconds);
    const label = parts.hasHours
      ? `${parts.hours}:${parts.minutes}:${parts.seconds}`
      : `${parts.minutes}:${parts.seconds}`;
    const phaseLabel =
      runningTimer.runtime.phase === "focus"
        ? runningTimer.subject || "Focus"
        : "Break";
    document.title = `${label} · ${phaseLabel} | Plomodoro`;
  }, [hydrated, primaryTimerConfig, state.timers, nowMs]);

  useEffect(() => {
    return () => {
      if (initialTitleRef.current && typeof document !== "undefined") {
        document.title = initialTitleRef.current;
      }
    };
  }, []);

  const mutateTimerInstance = useCallback(
    (
      timerId: string,
      updater: (curr: StudioPersistedState["timers"][string]) => StudioPersistedState["timers"][string]
    ) => {
      setState((prev) => {
        const curr =
          prev.timers[timerId] ??
          createTimerInstanceFromSettings(
            timerId,
            prev.timerSettings,
            timerId === "timer" ? prev.science.currentSubject : "Study Timer",
            true
          );
        const nextInst = updater(curr);
        return {
          ...prev,
          timers: {
            ...prev.timers,
            [timerId]: nextInst,
          },
          ...(timerId === "timer"
            ? {
                timerSettings: nextInst.settings,
                runtime: nextInst.runtime,
                science: { ...prev.science, currentSubject: nextInst.subject },
              }
            : {}),
        };
      });
    },
    []
  );

  const toggleTimerRunning = useCallback(
    (timerId: string) => {
      const now = Date.now();
      setActiveTimerId(timerId);
      setRecoveredPauseNotice((prev) =>
        prev && prev.timers.some((rt) => rt.id === timerId) ? null : prev
      );
      lastTickAliveMsRef.current = now;
      lastHbWriteMsRef.current = now;
      mutateTimerInstance(timerId, (curr) => {
        if (curr.runtime.running && curr.runtime.startedAtMs !== null) {
          const extra = Math.max(0, now - curr.runtime.startedAtMs);
          return {
            ...curr,
            runtime: {
              ...curr.runtime,
              running: false,
              startedAtMs: null,
              accumulatedElapsedMs: curr.runtime.accumulatedElapsedMs + extra,
            },
          };
        }
        const isCountdown =
          curr.settings.mode === "marathon" ||
          curr.settings.mode === "pomodoro" ||
          (curr.settings.mode === "flowtime" && curr.runtime.phase !== "focus");
        const alreadyDone =
          isCountdown &&
          curr.runtime.targetDurationMs > 0 &&
          curr.runtime.accumulatedElapsedMs >= curr.runtime.targetDurationMs;
        return {
          ...curr,
          runtime: {
            ...curr.runtime,
            running: true,
            startedAtMs: now,
            accumulatedElapsedMs: alreadyDone ? 0 : curr.runtime.accumulatedElapsedMs,
          },
        };
      });
    },
    [mutateTimerInstance]
  );

  const resetTimerInstance = useCallback(
    (timerId: string) => {
      setRecoveredPauseNotice((prev) =>
        prev && prev.timers.some((rt) => rt.id === timerId) ? null : prev
      );
      mutateTimerInstance(timerId, (curr) => ({
        ...curr,
        runtime: {
          ...curr.runtime,
          running: false,
          startedAtMs: null,
          accumulatedElapsedMs: 0,
          lastCheckpointHour: 0,
          targetDurationMs: getPhaseDurationMs(curr.settings, curr.runtime.phase),
        },
      }));
    },
    [mutateTimerInstance]
  );

  const setTimerInstanceMode = useCallback(
    (timerId: string, mode: TimerMode) => {
      setActiveTimerId(timerId);
      mutateTimerInstance(timerId, (curr) => {
        const nextSettings = { ...curr.settings, mode };
        return {
          ...curr,
          settings: nextSettings,
          runtime: {
            phase: "focus",
            running: false,
            startedAtMs: null,
            accumulatedElapsedMs: 0,
            targetDurationMs: getPhaseDurationMs(nextSettings, "focus"),
            pomodoroCycle: 1,
            lastCheckpointHour: 0,
          },
        };
      });
    },
    [mutateTimerInstance]
  );

  const setTimerInstanceMarathonDuration = useCallback(
    (timerId: string, totalSeconds: number) => {
      const clamped = Math.max(60, Math.min(99 * 3600 + 59 * 60 + 59, totalSeconds));
      setActiveTimerId(timerId);
      mutateTimerInstance(timerId, (curr) => ({
        ...curr,
        settings: {
          ...curr.settings,
          mode: "marathon",
          marathonDurationSeconds: clamped,
        },
        runtime: {
          phase: "focus",
          running: false,
          startedAtMs: null,
          accumulatedElapsedMs: 0,
          targetDurationMs: clamped * 1000,
          pomodoroCycle: 1,
          lastCheckpointHour: 0,
        },
      }));
    },
    [mutateTimerInstance]
  );

  const updateTimerInstanceSettings = useCallback(
    (timerId: string, patch: Partial<TimerSettings>, resetToTarget = false) => {
      mutateTimerInstance(timerId, (curr) => {
        const nextSettings = { ...curr.settings, ...patch };
        return {
          ...curr,
          settings: nextSettings,
          runtime: resetToTarget
            ? {
                ...curr.runtime,
                running: false,
                startedAtMs: null,
                accumulatedElapsedMs: 0,
                targetDurationMs: getPhaseDurationMs(nextSettings, curr.runtime.phase),
              }
            : curr.runtime,
        };
      });
    },
    [mutateTimerInstance]
  );

  const updateTimerInstanceSubject = useCallback(
    (timerId: string, subject: string) => {
      mutateTimerInstance(timerId, (curr) => ({ ...curr, subject }));
    },
    [mutateTimerInstance]
  );

  const updateTimerInstanceCountsTowardStudy = useCallback(
    (timerId: string, countsTowardStudy: boolean) => {
      mutateTimerInstance(timerId, (curr) => ({ ...curr, countsTowardStudy }));
    },
    [mutateTimerInstance]
  );

  const switchTimerInstancePhase = useCallback(
    (timerId: string, phase: TimerPhase) => {
      mutateTimerInstance(timerId, (curr) => ({
        ...curr,
        runtime: {
          ...curr.runtime,
          phase,
          running: false,
          startedAtMs: null,
          accumulatedElapsedMs: 0,
          targetDurationMs: getPhaseDurationMs(curr.settings, phase),
        },
      }));
      if (phase === "focus") {
        setHydrationReminder((prev) =>
          prev?.reason === "break-window" ? null : prev
        );
      } else {
        const now = Date.now();
        const hyd = stateRef.current.hydration ?? DEFAULT_HYDRATION_STATE;
        const liveFocusSec = Math.max(
          hyd.focusSecondsSinceLastSip || 0,
          hydrationFocusSecRef.current
        );
        const snoozed = Boolean(hyd.snoozedUntilMs && now < hyd.snoozedUntilMs);
        if (hyd.remindersEnabled && !snoozed && liveFocusSec >= 12 * 60) {
          const mins = Math.max(12, Math.round(liveFocusSec / 60));
          setState((prev) => ({
            ...prev,
            hydration: {
              ...(prev.hydration ?? DEFAULT_HYDRATION_STATE),
              lastReminderAtMs: now,
            },
          }));
          setHydrationReminder({
            visible: true,
            reason: "break-window",
            focusMinutesSinceSip: mins,
          });
          if (hyd.chimeOnReminder) {
            soundEngine.playWaterDrop(
              stateRef.current.sound.masterVolume,
              stateRef.current.sound.muted,
              "nudge"
            );
          }
        }
      }
    },
    [mutateTimerInstance]
  );

  const startTimerInstanceEarnedBreak = useCallback(
    (timerId: string) => {
      const target = stateRef.current.timers[timerId];
      if (!target) return;
      const now = Date.now();
      const metrics = computeTimerMetrics(target.settings, target.runtime, now);
      const focusedSecs = Math.floor(metrics.liveElapsedMs / 1000);
      const earnedSecs = calculateEarnedBreakSeconds(
        focusedSecs,
        target.settings.flowtimeBreakRatio
      );
      if (target.countsTowardStudy && focusedSecs >= 60) {
        const win = { startedAt: now - focusedSecs * 1000, endedAt: now };
        if (stateRef.current.science.promptRecallOnComplete && timerId === "timer") {
          setPendingRecallLog({
            durationSeconds: focusedSecs,
            mode: "flowtime",
            subject: target.subject || "Flowtime Study",
            startedAtMs: win.startedAt,
            endedAtMs: win.endedAt,
          });
          setShowRecallModal(true);
        } else {
          recordStudySession(
            focusedSecs,
            "flowtime",
            undefined,
            undefined,
            target.subject || "Flowtime Study",
            win
          );
        }
      }
      mutateTimerInstance(timerId, (curr) => ({
        ...curr,
        runtime: {
          ...curr.runtime,
          phase: "short-break",
          running: true,
          startedAtMs: Date.now(),
          accumulatedElapsedMs: 0,
          targetDurationMs: earnedSecs * 1000,
        },
      }));
      pushToast(
        "Flowtime Break Started",
        `Earned ${Math.round(earnedSecs / 60)}m break from your deep focus block.`,
        "celebrate"
      );
      const hyd = stateRef.current.hydration ?? DEFAULT_HYDRATION_STATE;
      const liveFocusSec = Math.max(
        hyd.focusSecondsSinceLastSip || 0,
        hydrationFocusSecRef.current
      );
      const snoozed = Boolean(hyd.snoozedUntilMs && now < hyd.snoozedUntilMs);
      if (hyd.remindersEnabled && !snoozed && liveFocusSec >= 20 * 60) {
        const mins = Math.max(20, Math.round(liveFocusSec / 60));
        setState((prev) => ({
          ...prev,
          hydration: {
            ...(prev.hydration ?? DEFAULT_HYDRATION_STATE),
            lastReminderAtMs: now,
          },
        }));
        setHydrationReminder({
          visible: true,
          reason: "break-window",
          focusMinutesSinceSip: mins,
        });
        if (hyd.chimeOnReminder) {
          window.setTimeout(() => {
            soundEngine.playWaterDrop(
              stateRef.current.sound.masterVolume,
              stateRef.current.sound.muted,
              "nudge"
            );
          }, 700);
        }
      }
    },
    [mutateTimerInstance, pushToast, recordStudySession]
  );

  const finishTimerInstanceStopwatch = useCallback(
    (timerId: string) => {
      const target = stateRef.current.timers[timerId];
      if (!target) return;
      const now = Date.now();
      const metrics = computeTimerMetrics(target.settings, target.runtime, now);
      const secs = Math.floor(metrics.liveElapsedMs / 1000);
      if (target.countsTowardStudy && secs >= 10) {
        recordStudySession(
          secs,
          "stopwatch",
          undefined,
          undefined,
          target.subject || "Stopwatch Study",
          { startedAt: now - secs * 1000, endedAt: now }
        );
        pushToast("Stopwatch Logged", `Saved ${Math.round(secs / 60)}m session.`, "celebrate");
      }
      resetTimerInstance(timerId);
    },
    [pushToast, recordStudySession, resetTimerInstance]
  );

  const dismissRecoveredPause = useCallback(() => {
    setRecoveredPauseNotice(null);
  }, []);

  const resumeRecoveredTimers = useCallback(() => {
    const notice = recoveredPauseNotice;
    if (!notice) return;
    const now = Date.now();
    lastTickAliveMsRef.current = now;
    lastHbWriteMsRef.current = now;
    const ids = new Set(notice.timers.map((t) => t.id));
    setState((prev) => {
      const nextTimers = { ...prev.timers };
      for (const id of ids) {
        const curr = nextTimers[id];
        if (!curr || curr.runtime.running) continue;
        nextTimers[id] = {
          ...curr,
          runtime: {
            ...curr.runtime,
            running: true,
            startedAtMs: now,
          },
        };
      }
      return {
        ...prev,
        timers: nextTimers,
        ...(ids.has("timer") && nextTimers.timer ? { runtime: nextTimers.timer.runtime } : {}),
      };
    });
    writeHeartbeatRecord(studioStorageKeyForUser(userRef.current?.uid), {
      lastAliveAtMs: now,
      closedAtMs: null,
      frozenAtMs: null,
    });
    setRecoveredPauseNotice(null);
  }, [recoveredPauseNotice]);

  const logRecoveredTimersAndReset = useCallback(() => {
    const notice = recoveredPauseNotice;
    if (!notice) return;
    let loggedCount = 0;
    for (const rt of notice.timers) {
      const secs = Math.min(86400, Math.floor(rt.elapsedMs / 1000));
      if (rt.countsTowardStudy && rt.phase === "focus" && secs >= 60) {
        recordStudySession(
          secs,
          rt.mode,
          undefined,
          undefined,
          rt.title || "Focused Study",
          {
            startedAt: rt.pausedAtMs - secs * 1000,
            endedAt: rt.pausedAtMs,
          }
        );
        loggedCount += 1;
      }
      resetTimerInstance(rt.id);
    }
    if (loggedCount > 0) {
      pushToast("Session Logged", "Saved your active time before you stepped away.", "celebrate");
    }
    setRecoveredPauseNotice(null);
  }, [pushToast, recordStudySession, recoveredPauseNotice, resetTimerInstance]);

  const toggleRunning = useCallback(
    () => toggleTimerRunning(activeTimerId),
    [activeTimerId, toggleTimerRunning]
  );
  const resetTimer = useCallback(
    () => resetTimerInstance(activeTimerId),
    [activeTimerId, resetTimerInstance]
  );
  const setTimerMode = useCallback(
    (mode: TimerMode) => setTimerInstanceMode(activeTimerId, mode),
    [activeTimerId, setTimerInstanceMode]
  );
  const setMarathonDuration = useCallback(
    (secs: number) => setTimerInstanceMarathonDuration(activeTimerId, secs),
    [activeTimerId, setTimerInstanceMarathonDuration]
  );
  const updateTimerSettings = useCallback(
    (patch: Partial<TimerSettings>, resetToTarget = false) =>
      updateTimerInstanceSettings(activeTimerId, patch, resetToTarget),
    [activeTimerId, updateTimerInstanceSettings]
  );
  const switchPhase = useCallback(
    (phase: TimerPhase) => switchTimerInstancePhase(activeTimerId, phase),
    [activeTimerId, switchTimerInstancePhase]
  );
  const startEarnedFlowBreak = useCallback(
    () => startTimerInstanceEarnedBreak(activeTimerId),
    [activeTimerId, startTimerInstanceEarnedBreak]
  );
  const finishStopwatchAndLog = useCallback(
    () => finishTimerInstanceStopwatch(activeTimerId),
    [activeTimerId, finishTimerInstanceStopwatch]
  );

  const syncHistoryCounts = useCallback(() => {
    setLayoutHistoryCounts({
      past: layoutPastRef.current.length,
      future: layoutFutureRef.current.length,
    });
  }, []);

  const pushLayoutUndoSnapshot = useCallback(() => {
    const curr = stateRef.current;
    layoutPastRef.current = [
      ...layoutPastRef.current.slice(-39),
      {
        widgets: curr.widgets,
        clockConfigs: curr.clockConfigs,
        timers: curr.timers,
      },
    ];
    layoutFutureRef.current = [];
    syncHistoryCounts();
  }, [syncHistoryCounts]);

  const undoLayout = useCallback(() => {
    const prevSnap = layoutPastRef.current[layoutPastRef.current.length - 1];
    if (!prevSnap) return;
    layoutPastRef.current = layoutPastRef.current.slice(0, -1);
    const curr = stateRef.current;
    layoutFutureRef.current = [
      ...layoutFutureRef.current.slice(-39),
      {
        widgets: curr.widgets,
        clockConfigs: curr.clockConfigs,
        timers: curr.timers,
      },
    ];
    setState((prev) => ({
      ...prev,
      widgets: prevSnap.widgets,
      clockConfigs: prevSnap.clockConfigs,
      timers: prevSnap.timers,
    }));
    syncHistoryCounts();
    announce("Undid layout change");
  }, [announce, syncHistoryCounts]);

  const redoLayout = useCallback(() => {
    const nextSnap = layoutFutureRef.current[layoutFutureRef.current.length - 1];
    if (!nextSnap) return;
    layoutFutureRef.current = layoutFutureRef.current.slice(0, -1);
    const curr = stateRef.current;
    layoutPastRef.current = [
      ...layoutPastRef.current.slice(-39),
      {
        widgets: curr.widgets,
        clockConfigs: curr.clockConfigs,
        timers: curr.timers,
      },
    ];
    setState((prev) => ({
      ...prev,
      widgets: nextSnap.widgets,
      clockConfigs: nextSnap.clockConfigs,
      timers: nextSnap.timers,
    }));
    syncHistoryCounts();
    announce("Redid layout change");
  }, [announce, syncHistoryCounts]);

  const updateWidget = useCallback(
    (
      id: string,
      patch: Partial<WidgetLayoutItem>,
      stage?: StageDimensions
    ) => {
      const editingMobile = stage ? isMobileStage(stage) : false;
      setState((prev) => ({
        ...prev,
        widgets: prev.widgets.map((w) => {
          if (w.id !== id) return w;
          if (!editingMobile) {
            return { ...w, ...patch };
          }
          const hasGeomPatch =
            typeof patch.x === "number" ||
            typeof patch.y === "number" ||
            typeof patch.width === "number" ||
            typeof patch.height === "number" ||
            typeof patch.visible === "boolean";
          if (!hasGeomPatch) {
            return { ...w, ...patch };
          }
          const resolved = normalizedCenterToPixels(w, stage!);
          const nextMobile = {
            x: typeof patch.x === "number" ? patch.x : resolved.x,
            y: typeof patch.y === "number" ? patch.y : resolved.y,
            width: typeof patch.width === "number" ? patch.width : resolved.width,
            height: typeof patch.height === "number" ? patch.height : resolved.height,
            visible:
              typeof patch.visible === "boolean" ? patch.visible : resolved.visible,
          };
          const { x: _dx, y: _dy, width: _dw, height: _dh, visible: _dv, ...rest } = patch;
          void _dx;
          void _dy;
          void _dw;
          void _dh;
          void _dv;
          return {
            ...w,
            ...rest,
            mobile: nextMobile,
          };
        }),
      }));
    },
    []
  );

  const renameWidget = useCallback((id: string, nextTitle: string) => {
    const clean = nextTitle.slice(0, 40);
    setState((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) =>
        w.id === id ? { ...w, title: clean || w.kind } : w
      ),
      clockConfigs: prev.clockConfigs.map((c) =>
        c.id === id ? { ...c, label: clean || c.label } : c
      ),
    }));
  }, []);

  const updateWidgetAppearance = useCallback(
    (id: string, patch: Partial<WidgetAppearance> | null) => {
      setState((prev) => ({
        ...prev,
        widgets: prev.widgets.map((w) => {
          if (w.id !== id) return w;
          if (patch === null) {
            return { ...w, appearance: undefined };
          }
          return {
            ...w,
            appearance: {
              ...resolveWidgetAppearance(w),
              ...patch,
            },
          };
        }),
      }));
    },
    []
  );

  const bringWidgetToFront = useCallback((id: string) => {
    setState((prev) => {
      const currentMax = prev.widgets.reduce((m, w) => Math.max(m, w.zIndex), 20);
      const target = prev.widgets.find((w) => w.id === id);
      const alreadyStrictlyTop =
        target !== undefined &&
        target.zIndex === currentMax &&
        prev.widgets.every((w) => w.id === id || w.zIndex < currentMax);
      if (alreadyStrictlyTop && currentMax <= 40) return prev;

      const ordered = [...prev.widgets].sort((a, b) => {
        if (a.id === id) return 1;
        if (b.id === id) return -1;
        return a.zIndex - b.zIndex;
      });
      const nextZById = new Map<string, number>();
      ordered.forEach((w, idx) => {
        nextZById.set(w.id, 10 + idx);
      });

      return {
        ...prev,
        widgets: prev.widgets.map((w) => ({
          ...w,
          zIndex: nextZById.get(w.id) ?? w.zIndex,
        })),
      };
    });
  }, []);

  const sendWidgetToBack = useCallback(
    (id: string) => {
      pushLayoutUndoSnapshot();
      setState((prev) => {
        const ordered = [...prev.widgets].sort((a, b) => {
          if (a.id === id) return -1;
          if (b.id === id) return 1;
          return a.zIndex - b.zIndex;
        });
        const nextZById = new Map<string, number>();
        ordered.forEach((w, idx) => {
          nextZById.set(w.id, 10 + idx);
        });
        return {
          ...prev,
          widgets: prev.widgets.map((w) => ({
            ...w,
            zIndex: nextZById.get(w.id) ?? w.zIndex,
          })),
        };
      });
    },
    [pushLayoutUndoSnapshot]
  );

  const setWidgetSizePreset = useCallback(
    (id: string, preset: SizePreset, stage?: StageDimensions) => {
      const sizeMap: Record<
        "timer" | "clock" | "default",
        Record<"S" | "M" | "L" | "XL", { w: number; h: number }>
      > = {
        timer: {
          S: { w: 320, h: 350 },
          M: { w: 480, h: 460 },
          L: { w: 660, h: 520 },
          XL: { w: 840, h: 640 },
        },
        clock: {
          S: { w: 220, h: 86 },
          M: { w: 320, h: 126 },
          L: { w: 460, h: 184 },
          XL: { w: 680, h: 260 },
        },
        default: {
          S: { w: 240, h: 160 },
          M: { w: 320, h: 270 },
          L: { w: 440, h: 370 },
          XL: { w: 580, h: 480 },
        },
      };
      if (preset === "custom") return;
      pushLayoutUndoSnapshot();
      const target = stateRef.current.widgets.find((w) => w.id === id);
      if (!target) return;
      const group =
        target.kind === "timer"
          ? sizeMap.timer
          : target.kind === "clock"
          ? sizeMap.clock
          : sizeMap.default;
      const dims = group[preset];
      updateWidget(
        id,
        {
          width: dims.w,
          height: dims.h,
          sizePreset: preset,
        },
        stage
      );
      announce(`Resized widget to ${preset}`);
    },
    [announce, pushLayoutUndoSnapshot, updateWidget]
  );

  const dockWidget = useCallback(
    (
      id: string,
      spot: "center" | "top-left" | "top-right" | "bottom-left" | "bottom-right",
      stage: StageDimensions = { width: 1440, height: 900 }
    ) => {
      const target = stateRef.current.widgets.find((w) => w.id === id);
      if (!target) return;
      pushLayoutUndoSnapshot();
      const box = normalizedCenterToPixels(target, stage);
      const halfWFrac = (box.width / 2 + 16) / Math.max(320, stage.width);
      const halfHFracTop = (box.height / 2 + 20) / Math.max(360, stage.height);
      const halfHFracBottom = (box.height / 2 + 78) / Math.max(360, stage.height);
      const coords = {
        center: { x: 0.5, y: 0.5 },
        "top-left": { x: Math.min(0.45, halfWFrac), y: Math.min(0.45, halfHFracTop) },
        "top-right": { x: Math.max(0.55, 1 - halfWFrac), y: Math.min(0.45, halfHFracTop) },
        "bottom-left": { x: Math.min(0.45, halfWFrac), y: Math.max(0.55, 1 - halfHFracBottom) },
        "bottom-right": { x: Math.max(0.55, 1 - halfWFrac), y: Math.max(0.55, 1 - halfHFracBottom) },
      }[spot];
      updateWidget(
        id,
        { x: Number(coords.x.toFixed(5)), y: Number(coords.y.toFixed(5)) },
        stage
      );
      announce(`Moved widget to ${spot.replace("-", " ")}`);
    },
    [updateWidget, pushLayoutUndoSnapshot, announce]
  );

  const addWidgetFromBlueprint = useCallback(
    (
      templateId: string,
      stage: StageDimensions = { width: 1440, height: 900 }
    ): string | null => {
      const blueprint = WIDGET_BLUEPRINTS.find((b) => b.templateId === templateId);
      if (!blueprint) return null;
      pushLayoutUndoSnapshot();

      if (!blueprint.allowMultiple) {
        const existing = stateRef.current.widgets.find(
          (w) => w.kind === blueprint.kind
        );
        if (existing) {
          updateWidget(existing.id, { visible: true }, stage);
          bringWidgetToFront(existing.id);
          announce(`Opened ${existing.title}`);
          return existing.id;
        }
      }

      const created = createWidgetFromBlueprint(
        blueprint,
        stateRef.current.widgets,
        stateRef.current.timerSettings,
        stage
      );
      setState((prev) => ({
        ...prev,
        widgets: [...prev.widgets, created.widget],
        clockConfigs: created.clockConfig
          ? [...prev.clockConfigs, created.clockConfig]
          : prev.clockConfigs,
        timers: created.timerInstance
          ? { ...prev.timers, [created.widget.id]: created.timerInstance }
          : prev.timers,
      }));
      if (created.timerInstance) {
        setActiveTimerId(created.widget.id);
      }
      announce(`Added ${created.widget.title}`);
      return created.widget.id;
    },
    [announce, bringWidgetToFront, pushLayoutUndoSnapshot, updateWidget]
  );

  const duplicateWidget = useCallback(
    (id: string, stage: StageDimensions = { width: 1440, height: 900 }): string | null => {
      const source = stateRef.current.widgets.find((w) => w.id === id);
      if (!source) return null;
      pushLayoutUndoSnapshot();
      const newId = createUniqueWidgetId(source.kind);
      const maxZ = stateRef.current.widgets.reduce((m, w) => Math.max(m, w.zIndex), 20);
      const mobile = isMobileStage(stage);
      const sourceBox = normalizedCenterToPixels(source, stage);
      const offsetX = Math.min(0.92, sourceBox.x + 0.05);
      const offsetY = Math.min(0.88, sourceBox.y + 0.05);

      const newWidget: WidgetLayoutItem = {
        ...source,
        id: newId,
        title: `${source.title} (Copy)`.slice(0, 40),
        visible: true,
        locked: false,
        zIndex: maxZ + 1,
        x: mobile ? source.x : offsetX,
        y: mobile ? source.y : offsetY,
        mobile: mobile
          ? {
              x: offsetX,
              y: offsetY,
              width: sourceBox.width,
              height: sourceBox.height,
              visible: true,
            }
          : source.mobile,
      };

      const sourceTimer = stateRef.current.timers[id];
      const wasRunning = sourceTimer?.runtime.running ?? false;
      const clonedTimer =
        source.kind === "timer" && sourceTimer
          ? createTimerInstanceFromSettings(
              newId,
              sourceTimer.settings,
              `${sourceTimer.subject || source.title} (Copy)`.slice(0, 48),
              sourceTimer.countsTowardStudy
            )
          : undefined;

      const sourceClock = stateRef.current.clockConfigs.find((c) => c.id === id);
      const clonedClock =
        source.kind === "clock" && sourceClock
          ? { ...sourceClock, id: newId, label: `${sourceClock.label} (Copy)`.slice(0, 32) }
          : undefined;

      const sourceNote =
        source.kind === "notes"
          ? stateRef.current.notesByWidget?.[id] ?? stateRef.current.notesText
          : undefined;

      const sourceQuoteDeck =
        source.kind === "quote"
          ? stateRef.current.quotesByWidget?.[id] ?? {
              quotes: stateRef.current.quotes,
              activeIndex: stateRef.current.activeQuoteIndex,
            }
          : undefined;

      setState((prev) => ({
        ...prev,
        widgets: [...prev.widgets, newWidget],
        clockConfigs: clonedClock ? [...prev.clockConfigs, clonedClock] : prev.clockConfigs,
        timers: clonedTimer ? { ...prev.timers, [newId]: clonedTimer } : prev.timers,
        notesByWidget:
          typeof sourceNote === "string"
            ? { ...(prev.notesByWidget ?? {}), [newId]: sourceNote }
            : prev.notesByWidget,
        quotesByWidget: sourceQuoteDeck
          ? { ...(prev.quotesByWidget ?? {}), [newId]: sourceQuoteDeck }
          : prev.quotesByWidget,
      }));

      if (wasRunning) {
        pushToast(
          "Timer Duplicated",
          "Created an independent copy paused at 0 cleanly so study credit cannot double-count.",
          "info"
        );
      } else {
        announce(`Duplicated ${source.title}`);
      }
      return newId;
    },
    [announce, pushLayoutUndoSnapshot, pushToast]
  );

  const deleteWidgetInstance = useCallback(
    (id: string) => {
      if (id === "timer" || id === "clock-primary") {
        updateWidget(id, { visible: false });
        return;
      }
      const target = stateRef.current.widgets.find((w) => w.id === id);
      if (!target) return;
      pushLayoutUndoSnapshot();
      setState((prev) => {
        const nextTimers = { ...prev.timers };
        delete nextTimers[id];
        const nextNotes = { ...(prev.notesByWidget ?? {}) };
        delete nextNotes[id];
        const nextQuotes = { ...(prev.quotesByWidget ?? {}) };
        delete nextQuotes[id];
        return {
          ...prev,
          widgets: prev.widgets.filter((w) => w.id !== id),
          clockConfigs: prev.clockConfigs.filter((c) => c.id !== id),
          timers: nextTimers,
          notesByWidget: nextNotes,
          quotesByWidget: nextQuotes,
        };
      });
      if (activeTimerId === id) setActiveTimerId("timer");
      announce(`Removed ${target.title}`);
    },
    [activeTimerId, announce, pushLayoutUndoSnapshot, updateWidget]
  );

  const recoverOffscreen = useCallback(
    (stage: StageDimensions) => {
      pushLayoutUndoSnapshot();
      setState((prev) => ({
        ...prev,
        widgets: recoverOffscreenWidgets(prev.widgets, stage),
      }));
      announce("Recovered off-screen widgets onto canvas");
    },
    [announce, pushLayoutUndoSnapshot]
  );

  const addExtraClock = useCallback(
    (stage: StageDimensions = { width: 1440, height: 900 }) => {
      addWidgetFromBlueprint("clock-world", stage);
    },
    [addWidgetFromBlueprint]
  );

  const updateClockConfig = useCallback(
    (id: string, patch: Partial<ClockConfig>) => {
      setState((prev) => ({
        ...prev,
        clockConfigs: prev.clockConfigs.map((c) =>
          c.id === id ? { ...c, ...patch } : c
        ),
        widgets:
          typeof patch.label === "string"
            ? prev.widgets.map((w) => (w.id === id ? { ...w, title: patch.label! } : w))
            : prev.widgets,
      }));
    },
    []
  );

  const removeExtraClock = useCallback(
    (id: string) => {
      deleteWidgetInstance(id);
    },
    [deleteWidgetInstance]
  );

  const setTheme = useCallback((themeId: StudioThemeId) => {
    setState((prev) => ({ ...prev, themeId }));
  }, []);

  const setFontChoice = useCallback((fontChoice: FontChoiceId) => {
    setState((prev) => ({ ...prev, fontChoice }));
  }, []);

  const setCompanion = useCallback((companionId: CompanionId) => {
    setState((prev) => {
      if (prev.companionId === companionId) return prev;
      // Swap previous ring buddy down to the floor crew, keep the new ring buddy exclusively on the ring
      const withoutNew = prev.activeCompanions.filter((c) => c !== companionId);
      const nextActive = withoutNew.includes(prev.companionId)
        ? withoutNew
        : [prev.companionId, ...withoutNew];
      return {
        ...prev,
        companionId,
        activeCompanions: nextActive,
      };
    });
  }, []);

  const toggleActiveCompanion = useCallback((id: CompanionId) => {
    setState((prev) => {
      if (id === prev.companionId && prev.timerSettings.visualStyle === "companion-ring") {
        return prev;
      }
      const exists = prev.activeCompanions.includes(id);
      const next = exists
        ? prev.activeCompanions.filter((c) => c !== id)
        : [...prev.activeCompanions, id];
      return {
        ...prev,
        activeCompanions: next,
      };
    });
  }, []);

  const toggleFollowCursor = useCallback(() => {
    setState((prev) => ({ ...prev, followCursor: !prev.followCursor }));
  }, []);

  const toggleCompanionBiomes = useCallback(() => {
    setState((prev) => ({
      ...prev,
      showCompanionBiomes: !prev.showCompanionBiomes,
    }));
  }, []);

  const toggleWidgetNudging = useCallback(() => {
    setState((prev) => ({
      ...prev,
      allowWidgetNudging: !prev.allowWidgetNudging,
    }));
  }, []);

  const setDialogueOpacity = useCallback((opacity: number) => {
    const clamped = Math.max(0, Math.min(1, Number(opacity) || 0));
    setState((prev) => ({
      ...prev,
      companionDialogueOpacity: Number(clamped.toFixed(2)),
    }));
  }, []);

  const nudgeWidget = useCallback(
    (id: string, dxPct: number, dyPct: number) => {
      if (id === "timer") return;
      const canvasRect =
        typeof document !== "undefined"
          ? document.getElementById("studio-canvas")?.getBoundingClientRect()
          : null;
      const stage: StageDimensions = {
        width:
          canvasRect && canvasRect.width >= 300
            ? canvasRect.width
            : typeof window !== "undefined"
            ? Math.max(300, window.innerWidth)
            : 1440,
        height:
          canvasRect && canvasRect.height >= 360
            ? canvasRect.height
            : typeof window !== "undefined"
            ? Math.max(360, window.innerHeight)
            : 900,
      };
      setState((prev) => {
        if (!prev.allowWidgetNudging) return prev;
        return {
          ...prev,
          widgets: prev.widgets.map((w) => {
            if (w.id !== id || w.locked || !w.visible) return w;
            const box = normalizedCenterToPixels(w, stage);
            const minCx = box.width / 2 + 16;
            const maxCx = Math.max(minCx, stage.width - box.width / 2 - 16);
            const minCy = box.height / 2 + 16;
            const maxCy = Math.max(minCy, stage.height - box.height / 2 - 76);
            const nextCx = Math.max(minCx, Math.min(maxCx, (w.x + dxPct / 100) * stage.width));
            const nextCy = Math.max(minCy, Math.min(maxCy, (w.y + dyPct / 100) * stage.height));
            return {
              ...w,
              x: Number((nextCx / stage.width).toFixed(5)),
              y: Number((nextCy / stage.height).toFixed(5)),
            };
          }),
        };
      });
    },
    []
  );

  const updateBackground = useCallback((patch: Partial<BackgroundSettings>) => {
    setState((prev) => ({
      ...prev,
      background: { ...prev.background, ...patch },
    }));
  }, []);

  const updateBatterySettings = useCallback((patch: Partial<BatterySettings>) => {
    setState((prev) => ({
      ...prev,
      batterySettings: { ...prev.batterySettings, ...patch },
    }));
  }, []);

  const updateSound = useCallback((patch: Partial<SoundSettings>) => {
    setState((prev) => ({
      ...prev,
      sound: {
        ...prev.sound,
        ...patch,
        channels: patch.channels
          ? { ...prev.sound.channels, ...patch.channels }
          : prev.sound.channels,
      },
    }));
  }, []);

  const updateScience = useCallback((patch: Partial<SciencePlanState>) => {
    setState((prev) => ({
      ...prev,
      science: { ...prev.science, ...patch },
    }));
  }, []);

  const hydration = useMemo(
    () => state.hydration ?? DEFAULT_HYDRATION_STATE,
    [state.hydration]
  );
  const hydrationMetrics = useMemo(() => {
    const key = nowMs > 0 ? getLocalDateKey(new Date(nowMs)) : "";
    return computeHydrationMetrics(hydration, key, {
      unlockAll: isStudioAdminEmail(user?.email),
    });
  }, [hydration, nowMs, user?.email]);

  const triggerWaterFeedback = useCallback(
    (
      deltaMl: number,
      before: HydrationMetrics,
      after: HydrationMetrics,
      unit: HydrationState["unit"],
      source?: HydrationLogEntry["source"]
    ) => {
      if (deltaMl === 0) return;
      const now = Date.now();
      hydrationShiftCounterRef.current += 1;
      const shiftId = hydrationShiftCounterRef.current;

      if (deltaMl > 0) {
        if (deltaMl >= 50) {
          hydrationFocusSecRef.current = 0;
          if (source !== "break-prompt") {
            setHydrationReminder(null);
          }
        }
        const hitGoalNow = before.todayMl < before.goalMl && after.todayMl >= after.goalMl;
        const unlockedMore = after.unlockedSpiritIds.length > before.unlockedSpiritIds.length;
        const direction: HydrationShiftEvent["direction"] = hitGoalNow ? "bloom" : "up";

        if (deltaMl >= 25 || hitGoalNow) {
          soundEngine.playWaterDrop(
            stateRef.current.sound.masterVolume,
            stateRef.current.sound.muted,
            hitGoalNow ? "bloom" : "glug"
          );
          setHydrationCelebrationSignal((s) => s + 1);
        }
        setHydrationShift({ id: shiftId, direction, deltaMl, atMs: now });

        if (unlockedMore) {
          const newestId = after.unlockedSpiritIds[after.unlockedSpiritIds.length - 1]!;
          const spec = getWaterSpiritSpec(newestId);
          pushToast(
            `Unlocked ${spec.name}!`,
            `Daily goal met (${after.totalGoalsCompleted} goal day${after.totalGoalsCompleted === 1 ? "" : "s"}). Equip its Spirit, Frame & Banner in Leaderboard Profile!`,
            "celebrate",
            newestId
          );
        } else if (hitGoalNow) {
          pushToast(
            "Daily Hydration Goal Bloom!",
            `${after.activeSpirit.treeName} & ${after.activeSpirit.name} bloomed at ${formatWaterVolume(after.goalMl, unit)}.`,
            "celebrate",
            after.activeSpirit.id
          );
        }
        announce(`Logged ${formatWaterVolume(deltaMl, unit)} of water`);
      } else {
        soundEngine.playWaterDrop(
          stateRef.current.sound.masterVolume,
          stateRef.current.sound.muted,
          "drain"
        );
        setHydrationShift({ id: shiftId, direction: "down", deltaMl, atMs: now });
        announce(`Reduced intake by ${formatWaterVolume(Math.abs(deltaMl), unit)}`);
      }
    },
    [announce, pushToast]
  );

  const logWater = useCallback(
    (deltaMl: number, source: HydrationLogEntry["source"] = "quick-sip") => {
      const now = Date.now();
      const todayKey = getLocalDateKey(new Date(now));
      const accessOpts = { unlockAll: isStudioAdminEmail(userRef.current?.email) };
      const currHyd = stateRef.current.hydration ?? DEFAULT_HYDRATION_STATE;
      const before = computeHydrationMetrics(currHyd, todayKey, accessOpts);
      const nextHyd = applyHydrationDelta(currHyd, deltaMl, todayKey, source, now, accessOpts);
      if (nextHyd === currHyd) return;
      const after = computeHydrationMetrics(nextHyd, todayKey, accessOpts);
      const nextState: StudioPersistedState = { ...stateRef.current, hydration: nextHyd };
      stateRef.current = nextState;
      setState(nextState);
      triggerWaterFeedback(after.todayMl - before.todayMl, before, after, nextHyd.unit, source);
    },
    [triggerWaterFeedback]
  );

  const setWaterTodayMl = useCallback(
    (targetMl: number, source: HydrationLogEntry["source"] = "bottle-drag") => {
      const now = Date.now();
      const todayKey = getLocalDateKey(new Date(now));
      const accessOpts = { unlockAll: isStudioAdminEmail(userRef.current?.email) };
      const currHyd = stateRef.current.hydration ?? DEFAULT_HYDRATION_STATE;
      const before = computeHydrationMetrics(currHyd, todayKey, accessOpts);
      const { nextState: nextHyd, deltaMl } = setTodayHydrationTargetMl(
        currHyd,
        targetMl,
        todayKey,
        source,
        now,
        accessOpts
      );
      if (deltaMl === 0) return;
      const after = computeHydrationMetrics(nextHyd, todayKey, accessOpts);
      const nextState: StudioPersistedState = { ...stateRef.current, hydration: nextHyd };
      stateRef.current = nextState;
      setState(nextState);
      triggerWaterFeedback(deltaMl, before, after, nextHyd.unit, source);
    },
    [triggerWaterFeedback]
  );

  const undoLastWater = useCallback(() => {
    const now = Date.now();
    const todayKey = getLocalDateKey(new Date(now));
    const accessOpts = { unlockAll: isStudioAdminEmail(userRef.current?.email) };
    const currHyd = stateRef.current.hydration ?? DEFAULT_HYDRATION_STATE;
    const before = computeHydrationMetrics(currHyd, todayKey, accessOpts);
    const idx = [...currHyd.logs]
      .reverse()
      .findIndex((l) => l.dateKey === todayKey && l.amountMl > 0);
    if (idx === -1) return;
    const removeIndex = currHyd.logs.length - 1 - idx;
    const nextLogs = currHyd.logs.filter((_, i) => i !== removeIndex);
    const nextHyd = reconcileHydrationGoalProgress(
      { ...currHyd, logs: nextLogs },
      todayKey,
      accessOpts
    );
    const after = computeHydrationMetrics(nextHyd, todayKey, accessOpts);
    const nextState: StudioPersistedState = { ...stateRef.current, hydration: nextHyd };
    stateRef.current = nextState;
    setState(nextState);
    triggerWaterFeedback(after.todayMl - before.todayMl, before, after, nextHyd.unit);
  }, [triggerWaterFeedback]);

  const updateHydrationSettings = useCallback((patch: Partial<HydrationState>) => {
    const now = Date.now();
    const todayKey = getLocalDateKey(new Date(now));
    const accessOpts = { unlockAll: isStudioAdminEmail(userRef.current?.email) };
    setState((prev) => {
      const curr = prev.hydration ?? DEFAULT_HYDRATION_STATE;
      const next: HydrationState = {
        ...curr,
        ...patch,
        dailyGoalMl:
          patch.dailyGoalMl !== undefined
            ? clampHydrationGoalMl(patch.dailyGoalMl)
            : curr.dailyGoalMl,
        vesselSizeMl:
          patch.vesselSizeMl !== undefined
            ? clampVesselSizeMl(patch.vesselSizeMl)
            : curr.vesselSizeMl,
        activeSpiritId:
          patch.activeSpiritId && isWaterSpiritId(patch.activeSpiritId)
            ? patch.activeSpiritId
            : curr.activeSpiritId,
      };
      return {
        ...prev,
        hydration: reconcileHydrationGoalProgress(next, todayKey, accessOpts),
      };
    });
  }, []);

  const selectWaterSpirit = useCallback(
    (spiritId: WaterSpiritId) => {
      const todayKey = getLocalDateKey(new Date());
      const accessOpts = { unlockAll: isStudioAdminEmail(userRef.current?.email) };
      const currHyd = stateRef.current.hydration ?? DEFAULT_HYDRATION_STATE;
      const metrics = computeHydrationMetrics(currHyd, todayKey, accessOpts);
      const spec = getWaterSpiritSpec(spiritId);
      if (!metrics.unlockedSpiritIds.includes(spiritId)) {
        pushToast(
          `${spec.name} Locked`,
          `Complete ${spec.unlockGoalsNeeded} daily water goal${spec.unlockGoalsNeeded === 1 ? "" : "s"} to unlock.`,
          "info"
        );
        return;
      }
      const nextHyd = reconcileHydrationGoalProgress(
        {
          ...currHyd,
          activeSpiritId: spiritId,
          cosmeticsUpdatedAtMs: Date.now(),
        },
        todayKey,
        accessOpts
      );
      const nextState: StudioPersistedState = {
        ...stateRef.current,
        hydration: nextHyd,
      };
      stateRef.current = nextState;
      setState(nextState);
      if (userRef.current?.uid && cloudHydratedUidRef.current === userRef.current.uid) {
        void flushCloudSync(nextState);
      }
      announce(`Summoned ${spec.name} in your hydration sanctuary`);
      pushToast(
        `${spec.name} Joined`,
        "Your companion stays by your studio and break check-ins.",
        "info",
        spiritId
      );
    },
    [announce, flushCloudSync, pushToast]
  );

  const scheduleCosmeticCloudSync = useCallback(
    (initialAttempt = 0) => {
      const enqueue = (retryAttempt: number) => {
        if (cosmeticSyncTimerRef.current) {
          window.clearTimeout(cosmeticSyncTimerRef.current);
          cosmeticSyncTimerRef.current = null;
        }
        const activeUser = userRef.current;
        if (!activeUser?.uid) return;

        const epoch = authEpochRef.current;
        const elapsed = Date.now() - lastCloudCosmeticWriteMsRef.current;
        // Coalesce rapid cosmetic clicks and honor the 10s Firestore write cooldown transparently.
        const delayMs = elapsed < 10_600 ? Math.max(900, 10_600 - elapsed) : 850;
        setSyncStatus("syncing");

        cosmeticSyncTimerRef.current = window.setTimeout(() => {
          cosmeticSyncTimerRef.current = null;
          if (epoch !== authEpochRef.current || userRef.current?.uid !== activeUser.uid) {
            return;
          }
          void (async () => {
            const currentState = stateRef.current;
            const profileOk =
              cloudHydratedUidRef.current === activeUser.uid
                ? await flushCloudSync(currentState)
                : true;

            let boardCooldown = false;
            if (shareToLeaderboardRef.current) {
              const todayKey = getLocalDateKey(new Date());
              const accessOpts = { unlockAll: isStudioAdminEmail(activeUser.email) };
              const latestHyd = computeHydrationMetrics(
                currentState.hydration ?? DEFAULT_HYDRATION_STATE,
                todayKey,
                accessOpts
              );
              const boardRes = await updateLeaderboardProfileCosmetics({
                user: activeUser,
                cosmetics: {
                  activeSpiritId: latestHyd.activeSpirit.id,
                  avatarFrameId: latestHyd.avatarFrameId,
                  bannerId: latestHyd.bannerId,
                  profileEffectId: latestHyd.profileEffectId,
                  spiritLevel: latestHyd.spiritLevel,
                  unlockedSpiritCount: latestHyd.unlockedSpiritIds.length,
                  hydrationStreakDays: latestHyd.hydrationStreakDays,
                },
              });
              if (boardRes.ok) {
                lastCloudCosmeticWriteMsRef.current = Date.now();
              } else if (boardRes.cooldown) {
                boardCooldown = true;
              }
            }

            if (epoch !== authEpochRef.current || userRef.current?.uid !== activeUser.uid) {
              return;
            }

            if ((!profileOk || boardCooldown) && retryAttempt < 2) {
              lastCloudCosmeticWriteMsRef.current = Date.now();
              enqueue(retryAttempt + 1);
              return;
            }
            setSyncStatus("synced");
            setLastSyncedAtMs(Date.now());
          })();
        }, delayMs);
      };
      enqueue(initialAttempt);
    },
    [flushCloudSync]
  );

  const updateProfileCosmetics = useCallback(
    async (patch: {
      activeSpiritId?: WaterSpiritId;
      avatarFrameId?: CosmeticThemeId;
      bannerId?: CosmeticThemeId;
      profileEffectId?: CosmeticThemeId;
    }): Promise<{ ok: boolean; error?: string }> => {
      const todayKey = getLocalDateKey(new Date());
      const accessOpts = { unlockAll: isStudioAdminEmail(userRef.current?.email) };
      const currHyd = stateRef.current.hydration ?? DEFAULT_HYDRATION_STATE;
      const merged: HydrationState = {
        ...currHyd,
        ...(patch.activeSpiritId ? { activeSpiritId: patch.activeSpiritId } : {}),
        ...(patch.avatarFrameId ? { avatarFrameId: patch.avatarFrameId } : {}),
        ...(patch.bannerId ? { bannerId: patch.bannerId } : {}),
        ...(patch.profileEffectId ? { profileEffectId: patch.profileEffectId } : {}),
        cosmeticsUpdatedAtMs: Date.now(),
      };
      const sanitized = reconcileHydrationGoalProgress(merged, todayKey, accessOpts);
      const nextState: StudioPersistedState = {
        ...stateRef.current,
        hydration: sanitized,
      };

      stateRef.current = nextState;
      setState(nextState);
      const activeUser = userRef.current;
      try {
        window.localStorage.setItem(
          studioStorageKeyForUser(activeUser?.uid),
          JSON.stringify(nextState)
        );
      } catch {}
      announce("Updated profile spirit cosmetics");

      if (activeUser?.uid) {
        scheduleCosmeticCloudSync(0);
      }
      return { ok: true };
    },
    [announce, scheduleCosmeticCloudSync]
  );

  const dismissHydrationReminder = useCallback(() => {
    setHydrationReminder(null);
  }, []);

  const acknowledgeHydrationCheckIn = useCallback(() => {
    const now = Date.now();
    hydrationFocusSecRef.current = 0;
    setHydrationReminder(null);
    setState((prev) => ({
      ...prev,
      hydration: {
        ...(prev.hydration ?? DEFAULT_HYDRATION_STATE),
        focusSecondsSinceLastSip: 0,
        lastReminderAtMs: now,
        snoozedUntilMs: null,
      },
    }));
    announce("Hydration check-in acknowledged");
  }, [announce]);

  const snoozeHydrationReminder = useCallback((minutes = 25) => {
    const now = Date.now();
    setHydrationReminder(null);
    setState((prev) => ({
      ...prev,
      hydration: {
        ...(prev.hydration ?? DEFAULT_HYDRATION_STATE),
        snoozedUntilMs: now + minutes * 60_000,
        lastReminderAtMs: now,
      },
    }));
    announce(`Snoozed hydration reminder for ${minutes} minutes`);
  }, [announce]);

  const triggerHydrationNudgePreview = useCallback(() => {
    setHydrationReminder({
      visible: true,
      reason: "break-window",
      focusMinutesSinceSip: Math.max(
        1,
        stateRef.current.hydration?.intervalMinutes ?? 45
      ),
    });
  }, []);

  const uploadBackgroundFile = useCallback(
    async (file: File) => {
      setMediaBusy(true);
      try {
        const meta = await saveMediaAsset(file, "background");
        setMediaAssets((prev) => [meta, ...prev]);
        setState((prev) => ({
          ...prev,
          background: {
            ...prev.background,
            kind: "uploaded-media",
            uploadedAssetId: meta.id,
          },
        }));
        pushToast(
          "Saved Locally",
          `${file.name} stored in your browser vault (zero server upload).`,
          "info"
        );
      } catch (err) {
        pushToast(
          "Upload Failed",
          err instanceof Error ? err.message : "Could not read file.",
          "warning"
        );
      } finally {
        setMediaBusy(false);
      }
    },
    [pushToast]
  );

  const uploadCompanionFile = useCallback(
    async (file: File) => {
      setMediaBusy(true);
      try {
        const meta = await saveMediaAsset(file, "companion");
        setMediaAssets((prev) => [meta, ...prev]);
        setState((prev) => ({
          ...prev,
          companionId: "custom",
          customCompanionAssetId: meta.id,
        }));
        pushToast(
          "Custom Companion Ready",
          `${file.name} saved in browser.`,
          "celebrate"
        );
      } catch (err) {
        pushToast(
          "Companion Error",
          err instanceof Error
            ? err.message
            : "Could not load companion image.",
          "warning"
        );
      } finally {
        setMediaBusy(false);
      }
    },
    [pushToast]
  );

  const uploadAudioFile = useCallback(
    async (file: File) => {
      setMediaBusy(true);
      try {
        const meta = await saveMediaAsset(file, "audio");
        setMediaAssets((prev) => [meta, ...prev]);
        setState((prev) => ({
          ...prev,
          sound: {
            ...prev.sound,
            customAudioAssetId: meta.id,
            customAudioPlaying: true,
          },
        }));
        pushToast("Custom Audio Loaded", `${file.name} saved locally.`, "info");
      } catch (err) {
        pushToast(
          "Audio Error",
          err instanceof Error ? err.message : "Could not store audio.",
          "warning"
        );
      } finally {
        setMediaBusy(false);
      }
    },
    [pushToast]
  );

  const uploadCustomFontFile = useCallback(
    async (file: File) => {
      setMediaBusy(true);
      try {
        const meta = await saveAndApplyCustomFont(file);
        setCustomFont(meta);
        setState((prev) => ({ ...prev, fontChoice: "custom-uploaded" }));
        pushToast(
          "Custom Font Active",
          `${meta.fileName} is now live across your study studio.`,
          "celebrate"
        );
      } catch (err) {
        pushToast(
          "Font Load Failed",
          err instanceof Error ? err.message : "Unsupported font file.",
          "warning"
        );
      } finally {
        setMediaBusy(false);
      }
    },
    [pushToast]
  );

  const removeCustomFont = useCallback(async () => {
    await clearStoredCustomFont();
    setCustomFont(null);
    setState((prev) => ({
      ...prev,
      fontChoice:
        prev.fontChoice === "custom-uploaded"
          ? "flocus-modern"
          : prev.fontChoice,
    }));
  }, []);

  const removeMediaAsset = useCallback(async (id: string) => {
    await deleteMediaAsset(id);
    setMediaAssets((prev) => prev.filter((item) => item.id !== id));
    setState((prev) => ({
      ...prev,
      background:
        prev.background.uploadedAssetId === id
          ? { ...prev.background, kind: "scene", uploadedAssetId: null }
          : prev.background,
      customCompanionAssetId:
        prev.customCompanionAssetId === id ? null : prev.customCompanionAssetId,
      sound:
        prev.sound.customAudioAssetId === id
          ? { ...prev.sound, customAudioAssetId: null, customAudioPlaying: false }
          : prev.sound,
    }));
  }, []);

  const addTask = useCallback(
    (
      title: string,
      priority: TaskItem["priority"] = "medium",
      estimatedPomos = 2
    ) => {
      const clean = title.trim();
      if (!clean) return;
      const newTask: TaskItem = {
        id: `task-${Date.now().toString(36)}`,
        title: clean,
        priority,
        estimatedPomos,
        completedPomos: 0,
        completed: false,
        subtasks: [],
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
        activeTaskId: prev.activeTaskId ?? newTask.id,
      }));
    },
    []
  );

  const toggleTaskDone = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      ),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
      activeTaskId: prev.activeTaskId === id ? null : prev.activeTaskId,
    }));
  }, []);

  const pinTaskToAnchor = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target) return prev;
      return {
        ...prev,
        activeTaskId: id,
        science: { ...prev.science, currentSubject: target.title },
      };
    });
  }, []);

  const addSubtask = useCallback((taskId: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: [
                ...t.subtasks,
                {
                  id: `sub-${Date.now().toString(36)}`,
                  title: clean,
                  done: false,
                },
              ],
            }
          : t
      ),
    }));
  }, []);

  const toggleSubtask = useCallback((taskId: string, subId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) =>
                s.id === subId ? { ...s, done: !s.done } : s
              ),
            }
          : t
      ),
    }));
  }, []);

  const applyScenePreset = useCallback(
    (presetId: string) => {
      const preset = QUICK_SCENE_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      const p = preset.patch;
      setState((prev) => ({
        ...prev,
        themeId: p.themeId ?? prev.themeId,
        fontChoice: p.fontChoice ?? prev.fontChoice,
        companionId: p.companionId ?? prev.companionId,
        activeCompanions: p.activeCompanions ?? prev.activeCompanions,
        showCompanionBiomes:
          typeof p.showCompanionBiomes === "boolean"
            ? p.showCompanionBiomes
            : prev.showCompanionBiomes,
        companionDialogueOpacity:
          typeof p.companionDialogueOpacity === "number"
            ? Math.max(0, Math.min(1, p.companionDialogueOpacity))
            : prev.companionDialogueOpacity,
        timerSettings: p.timerSettings ?? prev.timerSettings,
        clockConfigs: p.clockConfigs ?? prev.clockConfigs,
        background: p.background ?? prev.background,
        widgets: p.widgets ?? prev.widgets,
        timers: p.timerSettings
          ? {
              ...prev.timers,
              timer: createTimerInstanceFromSettings(
                "timer",
                p.timerSettings,
                prev.science.currentSubject,
                true
              ),
            }
          : prev.timers,
        runtime: p.timerSettings
          ? {
              ...prev.runtime,
              phase: "focus",
              running: false,
              startedAtMs: null,
              accumulatedElapsedMs: 0,
              targetDurationMs: getPhaseDurationMs(p.timerSettings, "focus"),
            }
          : prev.runtime,
      }));
      pushToast("Scene Applied", preset.label, "info");
    },
    [pushToast]
  );

  const exportSceneJson = useCallback((): string => {
    const snapshot: StudioSceneSnapshot = {
      version: 2,
      name: "My Study Studio Scene",
      themeId: state.themeId,
      fontChoice: state.fontChoice,
      companionId: state.companionId,
      activeCompanions: state.activeCompanions,
      followCursor: state.followCursor,
      showCompanionBiomes: state.showCompanionBiomes,
      allowWidgetNudging: state.allowWidgetNudging,
      companionDialogueOpacity: state.companionDialogueOpacity,
      customCompanionAssetId: state.customCompanionAssetId,
      timerSettings: state.timerSettings,
      timers: state.timers,
      background: state.background,
      clockConfigs: state.clockConfigs,
      batterySettings: state.batterySettings,
      widgets: state.widgets,
      snapToGrid: state.snapToGrid,
    };
    return JSON.stringify(snapshot, null, 2);
  }, [state]);

  const importSceneJson = useCallback(
    (rawJson: string): boolean => {
      try {
        const snap = JSON.parse(rawJson) as Partial<StudioSceneSnapshot>;
        if ((snap.version !== 1 && snap.version !== 2) || !snap.widgets) return false;
        pushLayoutUndoSnapshot();
        const migratedWidgets = normalizeAndMigrateWidgets(snap.widgets);
        setState((prev) => {
          const nextSettings = snap.timerSettings ?? prev.timerSettings;
          const nextTimers = snap.timers
            ? normalizeTimersMap(
                { timers: snap.timers, science: prev.science },
                migratedWidgets,
                nextSettings,
                prev.runtime
              )
            : normalizeTimersMap(
                { timers: prev.timers, science: prev.science },
                migratedWidgets,
                nextSettings,
                prev.runtime
              );
          return {
            ...prev,
            layoutVersion: 2,
            themeId: snap.themeId ?? prev.themeId,
            fontChoice: snap.fontChoice ?? prev.fontChoice,
            companionId: snap.companionId ?? prev.companionId,
            activeCompanions: Array.isArray(snap.activeCompanions)
              ? snap.activeCompanions
              : prev.activeCompanions,
            followCursor:
              typeof snap.followCursor === "boolean"
                ? snap.followCursor
                : prev.followCursor,
            showCompanionBiomes:
              typeof snap.showCompanionBiomes === "boolean"
                ? snap.showCompanionBiomes
                : prev.showCompanionBiomes,
            allowWidgetNudging:
              typeof snap.allowWidgetNudging === "boolean"
                ? snap.allowWidgetNudging
                : prev.allowWidgetNudging,
            companionDialogueOpacity:
              typeof snap.companionDialogueOpacity === "number"
                ? Math.max(0, Math.min(1, snap.companionDialogueOpacity))
                : prev.companionDialogueOpacity,
            timerSettings: nextSettings,
            timers: nextTimers,
            background: snap.background ?? prev.background,
            clockConfigs: snap.clockConfigs ?? prev.clockConfigs,
            batterySettings: snap.batterySettings ?? prev.batterySettings,
            widgets: migratedWidgets,
            snapToGrid:
              typeof snap.snapToGrid === "boolean"
                ? snap.snapToGrid
                : prev.snapToGrid,
          };
        });
        pushToast("Scene Imported", "Loaded your saved canvas layout.", "celebrate");
        return true;
      } catch {
        return false;
      }
    },
    [pushLayoutUndoSnapshot, pushToast]
  );

  const resetCanvasLayout = useCallback(() => {
    pushLayoutUndoSnapshot();
    setState((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => {
        const def = DEFAULT_WIDGETS.find((d) => d.id === w.id);
        if (!def) return w;
        return {
          ...def,
          visible: w.visible,
          appearance: w.appearance,
        };
      }),
    }));
    announce("Canvas layout reset to default positions");
  }, [announce, pushLayoutUndoSnapshot]);

  const applyWidgetAppearanceToAll = useCallback((appearance: WidgetAppearance) => {
    setState((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => ({
        ...w,
        appearance: { ...appearance },
      })),
    }));
    announce("Applied widget surface style to all widgets");
  }, [announce]);

  const submitRecallModal = useCallback(
    (recallNote: string, zeigarnikHook: string) => {
      if (pendingRecallLog) {
        const win =
          pendingRecallLog.startedAtMs && pendingRecallLog.endedAtMs
            ? {
                startedAt: pendingRecallLog.startedAtMs,
                endedAt: pendingRecallLog.endedAtMs,
              }
            : undefined;
        recordStudySession(
          pendingRecallLog.durationSeconds,
          pendingRecallLog.mode,
          recallNote.trim() || undefined,
          zeigarnikHook.trim() || undefined,
          pendingRecallLog.subject,
          win
        );
      }
      if (zeigarnikHook.trim()) {
        setState((prev) => ({
          ...prev,
          science: { ...prev.science, zeigarnikHook: zeigarnikHook.trim() },
        }));
      }
      setShowRecallModal(false);
      setPendingRecallLog(null);
      pushToast(
        "Recall Logged",
        "Memory retrieval + Zeigarnik hook saved.",
        "celebrate"
      );
    },
    [pendingRecallLog, recordStudySession, pushToast]
  );

  const skipRecallModal = useCallback(() => {
    if (pendingRecallLog) {
      const win =
        pendingRecallLog.startedAtMs && pendingRecallLog.endedAtMs
          ? {
              startedAt: pendingRecallLog.startedAtMs,
              endedAt: pendingRecallLog.endedAtMs,
            }
          : undefined;
      recordStudySession(
        pendingRecallLog.durationSeconds,
        pendingRecallLog.mode,
        undefined,
        undefined,
        pendingRecallLog.subject,
        win
      );
    }
    setShowRecallModal(false);
    setPendingRecallLog(null);
  }, [pendingRecallLog, recordStudySession]);

  const updateNotesForWidget = useCallback((widgetId: string, val: string) => {
    setState((prev) => {
      if (widgetId === "notes") {
        return { ...prev, notesText: val };
      }
      return {
        ...prev,
        notesByWidget: {
          ...(prev.notesByWidget ?? {}),
          [widgetId]: val,
        },
      };
    });
  }, []);

  const advanceQuoteForWidget = useCallback((widgetId: string) => {
    setState((prev) => {
      if (widgetId === "quote") {
        return {
          ...prev,
          activeQuoteIndex: (prev.activeQuoteIndex + 1) % Math.max(1, prev.quotes.length),
        };
      }
      const curr = prev.quotesByWidget?.[widgetId] ?? {
        quotes: prev.quotes,
        activeIndex: 0,
      };
      return {
        ...prev,
        quotesByWidget: {
          ...(prev.quotesByWidget ?? {}),
          [widgetId]: {
            ...curr,
            activeIndex: (curr.activeIndex + 1) % Math.max(1, curr.quotes.length),
          },
        },
      };
    });
  }, []);

  const saveCustomQuoteForWidget = useCallback((widgetId: string, quote: string) => {
    setState((prev) => {
      if (widgetId === "quote") {
        return {
          ...prev,
          quotes: [quote, ...prev.quotes],
          activeQuoteIndex: 0,
        };
      }
      const curr = prev.quotesByWidget?.[widgetId] ?? {
        quotes: prev.quotes,
        activeIndex: 0,
      };
      return {
        ...prev,
        quotesByWidget: {
          ...(prev.quotesByWidget ?? {}),
          [widgetId]: {
            quotes: [quote, ...curr.quotes],
            activeIndex: 0,
          },
        },
      };
    });
  }, []);

  return {
    state,
    setState,
    booting,
    bootError,
    setBootError,
    nowMs,
    filmMode,
    setFilmMode,
    liveAnnouncement,
    toasts,
    recoveredPauseNotice,
    dismissRecoveredPause,
    resumeRecoveredTimers,
    logRecoveredTimersAndReset,
    user,
    authBusy,
    syncStatus,
    lastSyncedAtMs,
    shareToLeaderboard,
    signInWithGoogle,
    signOutUser,
    syncNow: () => flushCloudSync(),
    toggleShareToLeaderboard,
    postLatestToLeaderboard,
    postRunningTimerToLeaderboard,
    deleteAccountData,
    timerMetrics,
    activeTimerId,
    setActiveTimerId,
    canUndoLayout: layoutHistoryCounts.past > 0,
    canRedoLayout: layoutHistoryCounts.future > 0,
    pushLayoutUndoSnapshot,
    undoLayout,
    redoLayout,
    mediaAssets,
    customFont,
    activeBgUrl,
    activeBgMime,
    activeCompanionUrl,
    activeAudioUrl,
    mediaBusy,
    showRecallModal,
    pendingRecallLog,
    toggleRunning,
    resetTimer,
    setTimerMode,
    setMarathonDuration,
    updateTimerSettings,
    switchPhase,
    startEarnedFlowBreak,
    finishStopwatchAndLog,
    toggleTimerRunning,
    resetTimerInstance,
    setTimerInstanceMode,
    setTimerInstanceMarathonDuration,
    updateTimerInstanceSettings,
    updateTimerInstanceSubject,
    updateTimerInstanceCountsTowardStudy,
    switchTimerInstancePhase,
    startTimerInstanceEarnedBreak,
    finishTimerInstanceStopwatch,
    updateWidget,
    renameWidget,
    updateWidgetAppearance,
    bringWidgetToFront,
    sendWidgetToBack,
    setWidgetSizePreset,
    dockWidget,
    recoverOffscreen,
    addWidgetFromBlueprint,
    duplicateWidget,
    deleteWidgetInstance,
    addExtraClock,
    updateClockConfig,
    removeExtraClock,
    updateNotesForWidget,
    advanceQuoteForWidget,
    saveCustomQuoteForWidget,
    setTheme,
    setFontChoice,
    setCompanion,
    toggleActiveCompanion,
    toggleFollowCursor,
    toggleCompanionBiomes,
    toggleWidgetNudging,
    setDialogueOpacity,
    nudgeWidget,
    updateBackground,
    updateBatterySettings,
    updateSound,
    updateScience,
    uploadBackgroundFile,
    uploadCompanionFile,
    uploadAudioFile,
    uploadCustomFontFile,
    removeCustomFont,
    removeMediaAsset,
    addTask,
    toggleTaskDone,
    deleteTask,
    pinTaskToAnchor,
    addSubtask,
    toggleSubtask,
    applyScenePreset,
    exportSceneJson,
    importSceneJson,
    resetCanvasLayout,
    applyWidgetAppearanceToAll,
    submitRecallModal,
    skipRecallModal,
    pushToast,
    hydration,
    hydrationMetrics,
    hydrationReminder,
    hydrationCelebrationSignal,
    hydrationShift,
    logWater,
    setWaterTodayMl,
    undoLastWater,
    updateHydrationSettings,
    selectWaterSpirit,
    updateProfileCosmetics,
    dismissHydrationReminder,
    acknowledgeHydrationCheckIn,
    snoozeHydrationReminder,
    triggerHydrationNudgePreview,
  };
}
