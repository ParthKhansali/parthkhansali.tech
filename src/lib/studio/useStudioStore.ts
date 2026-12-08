"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  completeGoogleRedirect,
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
  getQuotaPauseRemainingMinutes,
  recordVerifiedStudioSession,
  removeLeaderboardEntry,
  saveCloudStudioProfile,
  trackStudioEvent,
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
  DEFAULT_WIDGETS,
  INITIAL_STUDIO_STATE,
  QUICK_SCENE_PRESETS,
} from "@/lib/studio/presets";
import { soundEngine } from "@/lib/studio/soundEngine";
import {
  calculateEarnedBreakSeconds,
  formatDurationClock,
  getLocalDateKey,
} from "@/lib/studio/studyScience";
import {
  foldExcessLogsIntoArchive,
  mergeStudioStates,
  safeParseState,
  STUDIO_STORAGE_KEY,
  studioStorageKeyForUser,
} from "@/lib/studio/useStudioStoreHelpers";
import { resolveWidgetAppearance } from "@/lib/studio/widgetAppearance";
import type {
  BackgroundSettings,
  BatterySettings,
  ClockConfig,
  CompanionId,
  CustomFontMeta,
  FontChoiceId,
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
  TimerSettings,
  WidgetAppearance,
  WidgetLayoutItem,
} from "@/types/studio";

export interface ToastBanner {
  id: string;
  title: string;
  message: string;
  kind: "info" | "celebrate" | "warning";
}

function getPhaseDurationMs(
  settings: TimerSettings,
  phase: TimerPhase
): number {
  if (settings.mode === "marathon") {
    return Math.max(1000, settings.marathonDurationSeconds * 1000);
  }
  if (settings.mode === "pomodoro") {
    if (phase === "focus") return settings.pomodoroFocusMinutes * 60 * 1000;
    if (phase === "short-break")
      return settings.pomodoroShortBreakMinutes * 60 * 1000;
    return settings.pomodoroLongBreakMinutes * 60 * 1000;
  }
  return 0;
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
  const [showRecallModal, setShowRecallModal] = useState(false);
  const [pendingRecallLog, setPendingRecallLog] = useState<{
    durationSeconds: number;
    mode: TimerMode;
    subject: string;
  } | null>(null);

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
    (title: string, message: string, kind: ToastBanner["kind"] = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, message, kind }]);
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
        const uidRaw = window.localStorage.getItem(studioStorageKeyForUser(nextUser.uid));
        if (uidRaw) {
          setState(safeParseState(uidRaw));
        }
        void hydrateUserCloud(nextUser);
      } else {
        const guestRaw = window.localStorage.getItem(STUDIO_STORAGE_KEY);
        setState(safeParseState(guestRaw));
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
        const storedRaw = savedUser
          ? window.localStorage.getItem(studioStorageKeyForUser(savedUser.uid))
          : window.localStorage.getItem(STUDIO_STORAGE_KEY);
        const restored = safeParseState(storedRaw);
        const [assets, fontMeta] = await Promise.all([
          listMediaAssets().catch(() => [] as MediaAssetMeta[]),
          hydrateStoredCustomFont().catch(() => null),
        ]);
        if (cancelled) return;
        setState(restored);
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

  // Flush unsynced edits cleanly if tab becomes hidden
  useEffect(() => {
    const onVisChange = () => {
      if (document.visibilityState === "hidden" && userRef.current) {
        void flushCloudSync();
      }
    };
    document.addEventListener("visibilitychange", onVisChange);
    return () => document.removeEventListener("visibilitychange", onVisChange);
  }, [flushCloudSync]);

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
      zeigarnikHook?: string
    ) => {
      if (durationSeconds < 10) return;
      const endedAt = Date.now();
      const randSuffix = Math.random().toString(36).slice(2, 8);
      const entry: StudySessionLog = {
        id: `log-${endedAt}-${randSuffix}`,
        dateKey: getLocalDateKey(new Date(endedAt)),
        startedAt: endedAt - durationSeconds * 1000,
        endedAt,
        durationSeconds,
        mode,
        subject: stateRef.current.science.currentSubject || "Focused Study",
        recallNote,
        zeigarnikHook,
      };
      const folded = foldExcessLogsIntoArchive(
        [...stateRef.current.logs, entry],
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
      setState(nextState);

      const sessionMinutes = Math.max(1, Math.round(durationSeconds / 60));
      void trackStudioEvent("studio_session_complete", {
        mode,
        minutes: sessionMinutes,
      });

      const activeUser = userRef.current;
      if (activeUser?.uid) {
        void flushCloudSync(nextState);
        if (durationSeconds >= 60) {
          void recordVerifiedStudioSession({
            user: activeUser,
            session: entry,
            shareToLeaderboard: shareToLeaderboardRef.current,
            streakDays: computeFocusStreakDays(nextState.logs, nextState.dailyArchive),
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

  const postLatestToLeaderboard = useCallback(async () => {
    const activeUser = userRef.current;
    if (!activeUser?.uid) return false;
    const eligible = [...stateRef.current.logs]
      .reverse()
      .find((l) => l.durationSeconds >= 60);
    if (!eligible) {
      pushToast("No Session Yet", "Complete at least 1 minute of focus first.", "warning");
      return false;
    }

    const res = await recordVerifiedStudioSession({
      user: activeUser,
      session: eligible,
      shareToLeaderboard: true,
      streakDays: computeFocusStreakDays(stateRef.current.logs, stateRef.current.dailyArchive),
    });

    if (res.ok && res.leaderboardUpdated) {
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
      return true;
    }

    pushToast(
      res.duplicate ? "Already Recorded" : "Post Blocked",
      res.error || "Could not post this session right now.",
      res.duplicate ? "info" : "warning"
    );
    return false;
  }, [pushToast]);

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

  // Drift-free interval driving live clock, hourly marathon nudges, and countdown completion
  useEffect(() => {
    const intervalMs = state.runtime.running ? 60 : 500;
    const id = window.setInterval(() => {
      const tickNow = Date.now();
      setNowMs(tickNow);

      const curr = stateRef.current;
      if (!curr.runtime.running || curr.runtime.startedAtMs === null) return;

      const liveElapsedMs =
        curr.runtime.accumulatedElapsedMs +
        Math.max(0, tickNow - curr.runtime.startedAtMs);

      // Hourly marathon water/posture chime
      if (
        curr.runtime.phase === "focus" &&
        curr.timerSettings.hourlyCheckpointNudge
      ) {
        const elapsedHours = Math.floor(liveElapsedMs / 3600000);
        if (elapsedHours > curr.runtime.lastCheckpointHour && elapsedHours > 0) {
          setState((prev) => ({
            ...prev,
            runtime: { ...prev.runtime, lastCheckpointHour: elapsedHours },
          }));
          soundEngine.playChime(
            curr.sound.chime,
            curr.sound.masterVolume,
            curr.sound.muted
          );
          pushToast(
            `Hour ${elapsedHours} Milestone`,
            "Quick water sip and shoulder roll without stopping your marathon clock.",
            "celebrate"
          );
        }
      }

      const mode = curr.timerSettings.mode;
      const isCountUp =
        mode === "stopwatch" ||
        (mode === "flowtime" && curr.runtime.phase === "focus");

      if (
        !isCountUp &&
        curr.runtime.targetDurationMs > 0 &&
        liveElapsedMs >= curr.runtime.targetDurationMs
      ) {
        soundEngine.playChime(
          curr.sound.chime,
          curr.sound.masterVolume,
          curr.sound.muted
        );

        const finishedPhase = curr.runtime.phase;
        const durationSecs = Math.round(curr.runtime.targetDurationMs / 1000);

        if (finishedPhase === "focus") {
          if (curr.science.promptRecallOnComplete && durationSecs >= 60) {
            setPendingRecallLog({
              durationSeconds: durationSecs,
              mode,
              subject: curr.science.currentSubject || "Focused Study",
            });
            setShowRecallModal(true);
          } else {
            recordStudySession(durationSecs, mode);
          }

          if (mode === "pomodoro") {
            const isLongBreak =
              curr.runtime.pomodoroCycle %
                Math.max(1, curr.timerSettings.pomodoroLongBreakEvery) ===
              0;
            const nextPhase: TimerPhase = isLongBreak
              ? "long-break"
              : "short-break";
            const nextDuration = getPhaseDurationMs(
              curr.timerSettings,
              nextPhase
            );
            setState((prev) => ({
              ...prev,
              runtime: {
                ...prev.runtime,
                phase: nextPhase,
                running: prev.timerSettings.autoStartNext,
                startedAtMs: prev.timerSettings.autoStartNext
                  ? Date.now()
                  : null,
                accumulatedElapsedMs: 0,
                targetDurationMs: nextDuration,
              },
            }));
            pushToast(
              isLongBreak ? "Long Break Earned" : "Short Break Ready",
              "Your companion is resting with you. Jot down where you stopped.",
              "celebrate"
            );
          } else {
            setState((prev) => ({
              ...prev,
              runtime: {
                ...prev.runtime,
                running: false,
                startedAtMs: null,
                accumulatedElapsedMs: prev.runtime.targetDurationMs,
              },
            }));
            pushToast(
              "Marathon Complete!",
              "Incredible stamina. Your session has been logged.",
              "celebrate"
            );
          }
        } else {
          const nextCycle =
            mode === "pomodoro"
              ? curr.runtime.pomodoroCycle + 1
              : curr.runtime.pomodoroCycle;
          const nextDuration = getPhaseDurationMs(curr.timerSettings, "focus");
          setState((prev) => ({
            ...prev,
            runtime: {
              ...prev.runtime,
              phase: "focus",
              running: prev.timerSettings.autoStartNext,
              startedAtMs: prev.timerSettings.autoStartNext
                ? Date.now()
                : null,
              accumulatedElapsedMs: 0,
              targetDurationMs: nextDuration,
              pomodoroCycle: nextCycle,
            },
          }));
          pushToast(
            "Break Finished",
            "Check your Zeigarnik note and dive straight back in.",
            "info"
          );
        }
      }
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [state.runtime.running, pushToast, recordStudySession]);

  const timerMetrics = useMemo(() => {
    const {
      phase,
      running,
      startedAtMs,
      accumulatedElapsedMs,
      targetDurationMs,
    } = state.runtime;
    const mode = state.timerSettings.mode;

    const liveElapsedMs =
      running && startedAtMs !== null
        ? accumulatedElapsedMs + Math.max(0, nowMs - startedAtMs)
        : accumulatedElapsedMs;

    const isCountUp =
      mode === "stopwatch" || (mode === "flowtime" && phase === "focus");

    const remainingMs = isCountUp
      ? 0
      : Math.max(0, targetDurationMs - liveElapsedMs);

    // Stopwatch orbits once every 60 seconds (classical seconds-hand sweep) so the ring
    // companion visibly walks continuously instead of appearing parked for an hour.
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
        ? calculateEarnedBreakSeconds(
            Math.floor(liveElapsedMs / 1000),
            state.timerSettings.flowtimeBreakRatio
          )
        : 0;

    return {
      isCountUp,
      liveElapsedMs,
      remainingMs,
      progress,
      displaySeconds,
      earnedBreakSeconds,
    };
  }, [state.runtime, state.timerSettings, nowMs]);

  const initialTitleRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (initialTitleRef.current === null) {
      initialTitleRef.current = document.title;
    }
    if (!hydrated) return;
    const baseTitle =
      initialTitleRef.current ||
      "Study Studio: 24h Marathon & Pomodoro Focus Timer | Parth Khansali";
    const parts = formatDurationClock(timerMetrics.displaySeconds);
    const label = parts.hasHours
      ? `${parts.hours}:${parts.minutes}:${parts.seconds}`
      : `${parts.minutes}:${parts.seconds}`;
    const phaseLabel =
      state.runtime.phase === "focus"
        ? state.science.currentSubject || "Focus"
        : "Break";
    document.title = state.runtime.running
      ? `${label} · ${phaseLabel} | Study Studio`
      : baseTitle;
  }, [
    hydrated,
    timerMetrics.displaySeconds,
    state.runtime.running,
    state.runtime.phase,
    state.science.currentSubject,
  ]);

  useEffect(() => {
    return () => {
      if (initialTitleRef.current && typeof document !== "undefined") {
        document.title = initialTitleRef.current;
      }
    };
  }, []);

  const toggleRunning = useCallback(() => {
    const now = Date.now();
    setState((prev) => {
      if (prev.runtime.running && prev.runtime.startedAtMs !== null) {
        const extra = Math.max(0, now - prev.runtime.startedAtMs);
        return {
          ...prev,
          runtime: {
            ...prev.runtime,
            running: false,
            startedAtMs: null,
            accumulatedElapsedMs: prev.runtime.accumulatedElapsedMs + extra,
          },
        };
      }
      const isCountdown =
        prev.timerSettings.mode === "marathon" ||
        prev.timerSettings.mode === "pomodoro" ||
        (prev.timerSettings.mode === "flowtime" &&
          prev.runtime.phase !== "focus");
      const alreadyDone =
        isCountdown &&
        prev.runtime.targetDurationMs > 0 &&
        prev.runtime.accumulatedElapsedMs >= prev.runtime.targetDurationMs;

      return {
        ...prev,
        runtime: {
          ...prev.runtime,
          running: true,
          startedAtMs: now,
          accumulatedElapsedMs: alreadyDone
            ? 0
            : prev.runtime.accumulatedElapsedMs,
        },
      };
    });
  }, []);

  const resetTimer = useCallback(() => {
    setState((prev) => ({
      ...prev,
      runtime: {
        ...prev.runtime,
        running: false,
        startedAtMs: null,
        accumulatedElapsedMs: 0,
        lastCheckpointHour: 0,
        targetDurationMs: getPhaseDurationMs(
          prev.timerSettings,
          prev.runtime.phase
        ),
      },
    }));
  }, []);

  const setTimerMode = useCallback((mode: TimerMode) => {
    setState((prev) => {
      const nextSettings = { ...prev.timerSettings, mode };
      return {
        ...prev,
        timerSettings: nextSettings,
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
  }, []);

  const setMarathonDuration = useCallback((totalSeconds: number) => {
    const clamped = Math.max(
      60,
      Math.min(99 * 3600 + 59 * 60 + 59, totalSeconds)
    );
    setState((prev) => ({
      ...prev,
      timerSettings: {
        ...prev.timerSettings,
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
  }, []);

  const updateTimerSettings = useCallback(
    (patch: Partial<TimerSettings>, resetToTarget = false) => {
      setState((prev) => {
        const nextSettings = { ...prev.timerSettings, ...patch };
        return {
          ...prev,
          timerSettings: nextSettings,
          runtime: resetToTarget
            ? {
                ...prev.runtime,
                running: false,
                startedAtMs: null,
                accumulatedElapsedMs: 0,
                targetDurationMs: getPhaseDurationMs(
                  nextSettings,
                  prev.runtime.phase
                ),
              }
            : prev.runtime,
        };
      });
    },
    []
  );

  const switchPhase = useCallback((phase: TimerPhase) => {
    setState((prev) => ({
      ...prev,
      runtime: {
        ...prev.runtime,
        phase,
        running: false,
        startedAtMs: null,
        accumulatedElapsedMs: 0,
        targetDurationMs: getPhaseDurationMs(prev.timerSettings, phase),
      },
    }));
  }, []);

  const startEarnedFlowBreak = useCallback(() => {
    const focusedSecs = Math.floor(timerMetrics.liveElapsedMs / 1000);
    const earnedSecs = calculateEarnedBreakSeconds(
      focusedSecs,
      state.timerSettings.flowtimeBreakRatio
    );
    if (focusedSecs >= 60) {
      if (state.science.promptRecallOnComplete) {
        setPendingRecallLog({
          durationSeconds: focusedSecs,
          mode: "flowtime",
          subject: state.science.currentSubject || "Flowtime Study",
        });
        setShowRecallModal(true);
      } else {
        recordStudySession(focusedSecs, "flowtime");
      }
    }
    setState((prev) => ({
      ...prev,
      runtime: {
        ...prev.runtime,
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
  }, [
    timerMetrics.liveElapsedMs,
    state.timerSettings.flowtimeBreakRatio,
    state.science.promptRecallOnComplete,
    state.science.currentSubject,
    recordStudySession,
    pushToast,
  ]);

  const finishStopwatchAndLog = useCallback(() => {
    const secs = Math.floor(timerMetrics.liveElapsedMs / 1000);
    if (secs >= 10) {
      recordStudySession(secs, "stopwatch");
      pushToast(
        "Stopwatch Logged",
        `Saved ${Math.round(secs / 60)}m session.`,
        "celebrate"
      );
    }
    resetTimer();
  }, [timerMetrics.liveElapsedMs, recordStudySession, pushToast, resetTimer]);

  const updateWidget = useCallback(
    (id: string, patch: Partial<WidgetLayoutItem>) => {
      setState((prev) => ({
        ...prev,
        widgets: prev.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
      }));
    },
    []
  );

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

  const setWidgetSizePreset = useCallback(
    (id: string, preset: SizePreset) => {
      const sizeMap: Record<
        "timer" | "clock" | "default",
        Record<"S" | "M" | "L" | "XL", { w: number; h: number }>
      > = {
        timer: {
          S: { w: 340, h: 380 },
          M: { w: 500, h: 520 },
          L: { w: 660, h: 610 },
          XL: { w: 860, h: 690 },
        },
        clock: {
          S: { w: 220, h: 96 },
          M: { w: 320, h: 136 },
          L: { w: 460, h: 196 },
          XL: { w: 680, h: 280 },
        },
        default: {
          S: { w: 260, h: 180 },
          M: { w: 340, h: 280 },
          L: { w: 460, h: 390 },
          XL: { w: 620, h: 520 },
        },
      };
      if (preset === "custom") return;
      setState((prev) => ({
        ...prev,
        widgets: prev.widgets.map((w) => {
          if (w.id !== id) return w;
          const group =
            w.kind === "timer"
              ? sizeMap.timer
              : w.kind === "clock"
              ? sizeMap.clock
              : sizeMap.default;
          const dims = group[preset];
          return {
            ...w,
            width: dims.w,
            height: dims.h,
            sizePreset: preset,
          };
        }),
      }));
      announce(`Resized widget to ${preset}`);
    },
    [announce]
  );

  const dockWidget = useCallback(
    (
      id: string,
      spot: "center" | "top-left" | "top-right" | "bottom-left" | "bottom-right"
    ) => {
      const coords = {
        center: { xPct: 33, yPct: 16 },
        "top-left": { xPct: 3, yPct: 5 },
        "top-right": { xPct: 73, yPct: 5 },
        "bottom-left": { xPct: 3, yPct: 74 },
        "bottom-right": { xPct: 73, yPct: 74 },
      }[spot];
      updateWidget(id, coords);
      announce(`Moved widget to ${spot.replace("-", " ")}`);
    },
    [updateWidget, announce]
  );

  const addExtraClock = useCallback(() => {
    const newId = `clock-${Date.now().toString(36)}`;
    const newConfig: ClockConfig = {
      id: newId,
      label: "Tokyo / UTC",
      format: "24h",
      style: "digital",
      showSeconds: true,
      showDate: true,
      timeZone: "Asia/Tokyo",
    };
    const newWidget: WidgetLayoutItem = {
      id: newId,
      kind: "clock",
      title: "Secondary Clock",
      visible: true,
      xPct: 74,
      yPct: 22,
      width: 260,
      height: 120,
      zIndex: 25,
      sizePreset: "S",
      locked: false,
    };
    setState((prev) => ({
      ...prev,
      clockConfigs: [...prev.clockConfigs, newConfig],
      widgets: [...prev.widgets, newWidget],
    }));
  }, []);

  const updateClockConfig = useCallback(
    (id: string, patch: Partial<ClockConfig>) => {
      setState((prev) => ({
        ...prev,
        clockConfigs: prev.clockConfigs.map((c) =>
          c.id === id ? { ...c, ...patch } : c
        ),
      }));
    },
    []
  );

  const removeExtraClock = useCallback((id: string) => {
    if (id === "clock-primary") return;
    setState((prev) => ({
      ...prev,
      clockConfigs: prev.clockConfigs.filter((c) => c.id !== id),
      widgets: prev.widgets.filter((w) => w.id !== id),
    }));
  }, []);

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
      setState((prev) => {
        if (!prev.allowWidgetNudging) return prev;
        return {
          ...prev,
          widgets: prev.widgets.map((w) => {
            if (w.id !== id || w.locked || !w.visible) return w;
            const nextX = Math.max(2, Math.min(82, Number((w.xPct + dxPct).toFixed(2))));
            const nextY = Math.max(2, Math.min(82, Number((w.yPct + dyPct).toFixed(2))));
            return { ...w, xPct: nextX, yPct: nextY };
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
        showReelsGuide:
          typeof p.showReelsGuide === "boolean"
            ? p.showReelsGuide
            : prev.showReelsGuide,
        timerSettings: p.timerSettings ?? prev.timerSettings,
        background: p.background ?? prev.background,
        widgets: p.widgets ?? prev.widgets,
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
      version: 1,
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
      background: state.background,
      clockConfigs: state.clockConfigs,
      batterySettings: state.batterySettings,
      widgets: state.widgets,
      showReelsGuide: state.showReelsGuide,
      snapToGrid: state.snapToGrid,
    };
    return JSON.stringify(snapshot, null, 2);
  }, [state]);

  const importSceneJson = useCallback(
    (rawJson: string): boolean => {
      try {
        const snap = JSON.parse(rawJson) as Partial<StudioSceneSnapshot>;
        if (snap.version !== 1 || !snap.widgets) return false;
        setState((prev) => ({
          ...prev,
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
          timerSettings: snap.timerSettings ?? prev.timerSettings,
          background: snap.background ?? prev.background,
          clockConfigs: snap.clockConfigs ?? prev.clockConfigs,
          batterySettings: snap.batterySettings ?? prev.batterySettings,
          widgets: snap.widgets ?? prev.widgets,
          showReelsGuide:
            typeof snap.showReelsGuide === "boolean"
              ? snap.showReelsGuide
              : prev.showReelsGuide,
          snapToGrid:
            typeof snap.snapToGrid === "boolean"
              ? snap.snapToGrid
              : prev.snapToGrid,
        }));
        pushToast("Scene Imported", "Loaded your saved canvas layout.", "celebrate");
        return true;
      } catch {
        return false;
      }
    },
    [pushToast]
  );

  const resetCanvasLayout = useCallback(() => {
    setState((prev) => ({ ...prev, widgets: DEFAULT_WIDGETS }));
    announce("Canvas layout reset to default positions");
  }, [announce]);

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
        recordStudySession(
          pendingRecallLog.durationSeconds,
          pendingRecallLog.mode,
          recallNote.trim() || undefined,
          zeigarnikHook.trim() || undefined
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
      recordStudySession(pendingRecallLog.durationSeconds, pendingRecallLog.mode);
    }
    setShowRecallModal(false);
    setPendingRecallLog(null);
  }, [pendingRecallLog, recordStudySession]);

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
    deleteAccountData,
    timerMetrics,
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
    updateWidget,
    updateWidgetAppearance,
    bringWidgetToFront,
    setWidgetSizePreset,
    dockWidget,
    addExtraClock,
    updateClockConfig,
    removeExtraClock,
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
  };
}
