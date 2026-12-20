"use client";

import "@/components/studio/studio.css";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AccountLeaderboardDialog } from "@/components/studio/AccountLeaderboardDialog";
import { ActiveRecallModal } from "@/components/studio/ActiveRecallModal";
import { BackgroundLayer } from "@/components/studio/BackgroundLayer";
import { HydrationNudgeOverlay } from "@/components/studio/HydrationNudgeOverlay";
import { HydrationSettingsDialog } from "@/components/studio/HydrationSettingsDialog";
import { MinimalHydrationEdge } from "@/components/studio/MinimalHydrationEdge";
import { SpiritScreenAtmosphere } from "@/components/studio/SpiritScreenAtmosphere";
import { CanvasStage, isStudioShortcut } from "@/components/studio/CanvasStage";
import { CompanionScene } from "@/components/studio/companions/CompanionScene";
import { PaperCraftDefs } from "@/components/studio/PaperCraftDefs";
import { WatercolorChibiSprite } from "@/components/studio/WatercolorChibiArt";
import { RoamingCompanions } from "@/components/studio/companions/RoamingCompanions";
import { StudioPipController } from "@/components/studio/PipController";
import { ScienceAnalyticsDialog } from "@/components/studio/ScienceAnalyticsDialog";
import { StudioCustomizerDialog } from "@/components/studio/StudioCustomizerDialog";
import { StudioDialog } from "@/components/studio/StudioDialog";
import { StudioDock } from "@/components/studio/StudioDock";
import {
  StudioErrorScreen,
  StudioLoadingScreen,
} from "@/components/studio/StudioStates";
import { GPaySupportCard } from "@/components/ui/GPaySupportModal";
import {
  BatteryWidget,
  useBatteryTelemetry,
} from "@/components/studio/widgets/BatteryWidget";
import { ClockWidget } from "@/components/studio/widgets/ClockWidget";
import { CompanionWidget } from "@/components/studio/widgets/CompanionWidget";
import { HydrationBottleWidget } from "@/components/studio/widgets/HydrationBottleWidget";
import { NotesWidget } from "@/components/studio/widgets/NotesWidget";
import { QuoteWidget } from "@/components/studio/widgets/QuoteWidget";
import { SoundWidget } from "@/components/studio/widgets/SoundWidget";
import { StatsMiniWidget } from "@/components/studio/widgets/StatsMiniWidget";
import { StudyAnchorWidget } from "@/components/studio/widgets/StudyAnchorWidget";
import { TasksWidget } from "@/components/studio/widgets/TasksWidget";
import { TimerWidget } from "@/components/studio/widgets/TimerWidget";
import type {
  PetStatusSummary,
  SimStoryEntry,
  WorldPropId,
} from "@/lib/studio/companionSimEngine";
import { FONT_CHOICES, STUDIO_THEMES } from "@/lib/studio/presets";
import {
  normalizedCenterToPixels,
  type StageDimensions,
} from "@/lib/studio/canvasCoords";
import { hexToRgba } from "@/lib/studio/widgetAppearance";
import { soundEngine } from "@/lib/studio/soundEngine";
import { formatDurationClock, getLocalDateKey } from "@/lib/studio/studyScience";
import { formatShortDuration } from "@/lib/studio/timerHeartbeat";
import { computeTimerMetrics, useStudioStore } from "@/lib/studio/useStudioStore";
import type { WidgetLayoutItem } from "@/types/studio";

const subscribeNoop = () => () => {};

export function StudyStudio() {
  const isClient = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const store = useStudioStore();
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [hydrationSettingsOpen, setHydrationSettingsOpen] = useState(false);
  const [scienceOpen, setScienceOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [foodOpen, setFoodOpen] = useState(false);
  const [arrangeMode, setArrangeMode] = useState(false);
  const handleExitArrange = useCallback(() => setArrangeMode(false), []);
  const [stageSize, setStageSize] = useState<StageDimensions>({
    width: 1280,
    height: 800,
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pipActive, setPipActive] = useState(false);
  const batteryTelemetry = useBatteryTelemetry();
  const [tossSignal, setTossSignal] = useState(0);
  const [easterEggSignal, setEasterEggSignal] = useState(0);
  const [dropPropRequest, setDropPropRequest] = useState<{
    id: number;
    prop: WorldPropId;
  } | null>(null);
  const [petStories, setPetStories] = useState<SimStoryEntry[]>([]);
  const [petStatuses, setPetStatuses] = useState<PetStatusSummary[]>([]);

  const handleEcosystemUpdate = useCallback(
    (stories: SimStoryEntry[], statuses: PetStatusSummary[]) => {
      setPetStories(stories);
      setPetStatuses(statuses);
    },
    []
  );

  const handleDropProp = useCallback((prop: WorldPropId) => {
    setDropPropRequest((curr) => ({ id: (curr?.id ?? 0) + 1, prop }));
  }, []);

  const pipRef = useRef<StudioPipController | null>(null);

  const theme = STUDIO_THEMES[store.state.themeId] ?? STUDIO_THEMES["kyoto-dusk"];
  const fontDef = FONT_CHOICES[store.state.fontChoice] ?? FONT_CHOICES["flocus-modern"];

  const todayTotalSeconds = useMemo(() => {
    if (!isClient) return 0;
    const today = getLocalDateKey();
    const logged = store.state.logs
      .filter((l) => l.dateKey === today)
      .reduce((acc, l) => acc + l.durationSeconds, 0);
    const activeSec =
      store.state.runtime.phase === "focus"
        ? Math.floor(store.timerMetrics.liveElapsedMs / 1000)
        : 0;
    return logged + activeSec;
  }, [isClient, store.state.logs, store.state.runtime.phase, store.timerMetrics.liveElapsedMs]);

  const todayHoursLabel = useMemo(() => {
    const h = Math.floor(todayTotalSeconds / 3600);
    const m = Math.floor((todayTotalSeconds % 3600) / 60);
    return `${h}h ${String(m).padStart(2, "0")}m`;
  }, [todayTotalSeconds]);

  useEffect(() => {
    if (!pipRef.current || !pipActive) return;
    pipRef.current.draw({
      displaySeconds: store.timerMetrics.displaySeconds,
      progress: store.timerMetrics.progress,
      phase: store.state.runtime.phase,
      subject: store.state.science.currentSubject,
      companionId: store.state.companionId,
      accentColor: theme.vars.accent,
      groundColor: theme.vars.ground,
      inkColor: theme.vars.ink,
    });
  }, [
    pipActive,
    store.timerMetrics.displaySeconds,
    store.timerMetrics.progress,
    store.state.runtime.phase,
    store.state.science.currentSubject,
    store.state.companionId,
    theme.vars.accent,
    theme.vars.ground,
    theme.vars.ink,
  ]);

  useEffect(() => {
    return () => {
      pipRef.current?.dispose();
    };
  }, []);

  const handleTogglePip = async () => {
    try {
      if (!pipRef.current) {
        pipRef.current = new StudioPipController();
      }
      const next = await pipRef.current.toggle({
        displaySeconds: store.timerMetrics.displaySeconds,
        progress: store.timerMetrics.progress,
        phase: store.state.runtime.phase,
        subject: store.state.science.currentSubject,
        companionId: store.state.companionId,
        accentColor: theme.vars.accent,
        groundColor: theme.vars.ground,
        inkColor: theme.vars.ink,
      });
      setPipActive(next);
    } catch (err) {
      store.pushToast(
        "Picture-in-Picture",
        err instanceof Error ? err.message : "Could not launch floating timer.",
        "warning"
      );
      setPipActive(false);
    }
  };

  const toggleFullscreen = useCallback(async () => {
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void> | void;
      };
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      const activeEl = document.fullscreenElement || doc.webkitFullscreenElement;
      if (activeEl) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      }
    } catch {
      store.setFilmMode((f) => !f);
      store.pushToast(
        "Borderless Canvas",
        "Browser blocked OS fullscreen, toggled clean borderless view instead.",
        "info"
      );
    }
  }, [store]);

  useEffect(() => {
    const syncFs = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener("fullscreenchange", syncFs);
    document.addEventListener("webkitfullscreenchange", syncFs);
    return () => {
      document.removeEventListener("fullscreenchange", syncFs);
      document.removeEventListener("webkitfullscreenchange", syncFs);
    };
  }, []);

  useEffect(() => {
    const rootEl = document.documentElement;
    rootEl.dataset.studioRoute = "true";
    return () => {
      delete rootEl.dataset.studioRoute;
      delete rootEl.dataset.studioFilm;
      soundEngine.dispose();
    };
  }, []);

  useEffect(() => {
    const rootEl = document.documentElement;
    if (store.filmMode || isFullscreen) {
      rootEl.dataset.studioFilm = "true";
    } else {
      delete rootEl.dataset.studioFilm;
    }
  }, [store.filmMode, isFullscreen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // CanvasStage owns layout undo/redo. Leave other modified keys to the browser.
      if (e.metaKey || e.ctrlKey || e.altKey || !isStudioShortcut(e)) return;
      const externalDialogOpen = Boolean(
        document.querySelector("dialog[open], .awrs-modal-overlay, [role='dialog'][aria-modal='true']")
      );
      if (
        customizerOpen ||
        scienceOpen ||
        shortcutsOpen ||
        accountOpen ||
        foodOpen ||
        store.showRecallModal ||
        externalDialogOpen
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) store.toggleRunning();
      } else if (e.key === "h" || e.key === "H") {
        store.setFilmMode((f) => !f);
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        if (e.shiftKey) {
          store.setFilmMode(true);
        }
        void toggleFullscreen();
      } else if (e.key === "e" || e.key === "E") {
        setArrangeMode((a) => !a);
      } else if (e.key === "r" || e.key === "R") {
        store.resetTimer();
      } else if (e.key === "m" || e.key === "M") {
        store.updateSound({ muted: !store.state.sound.muted });
      } else if (e.key === "t" || e.key === "T") {
        setTossSignal((s) => s + 1);
      } else if (e.key === "?") {
        setShortcutsOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    customizerOpen,
    scienceOpen,
    shortcutsOpen,
    accountOpen,
    foodOpen,
    store,
    toggleFullscreen,
  ]);

  if (store.booting) {
    return (
      <StudioLoadingScreen
        companionId={store.state.companionId}
        customUrl={store.activeCompanionUrl}
      />
    );
  }

  if (store.bootError) {
    return (
      <StudioErrorScreen
        companionId={store.state.companionId}
        customUrl={store.activeCompanionUrl}
        detail={store.bootError}
        onRetry={() => window.location.reload()}
        onResetVault={() => {
          store.resetCanvasLayout();
          store.setBootError(null);
        }}
      />
    );
  }

  const themeVars: React.CSSProperties & Record<string, string> = {
    "--st-ground": theme.vars.ground,
    "--st-surface": theme.vars.surface,
    "--st-surface-strong": theme.vars.surfaceStrong,
    "--st-surface-paper": theme.isDark
      ? hexToRgba(theme.vars.ground, 0.66)
      : hexToRgba(theme.vars.ground, 0.84),
    "--st-surface-popover": theme.isDark
      ? hexToRgba(theme.vars.ground, 0.74)
      : hexToRgba(theme.vars.ground, 0.9),
    "--st-backdrop": theme.isDark
      ? hexToRgba(theme.vars.ground, 0.24)
      : hexToRgba(theme.vars.ground, 0.28),
    "--st-ink": theme.vars.ink,
    "--st-ink-muted": theme.vars.inkMuted,
    "--st-accent": theme.vars.accent,
    "--st-on-accent": theme.vars.onAccent,
    "--st-secondary": theme.vars.secondary,
    "--st-ring-track": theme.vars.ringTrack,
    "--st-border": theme.vars.border,
    "--st-font-display": fontDef.displayStack,
    "--st-font-script": fontDef.scriptStack,
    "--st-font-ui": fontDef.uiStack,
    "--st-font-digit": fontDef.digitStack,
  };

  const audioAssets = store.mediaAssets.filter((a) => a.kind === "audio");

  const renderWidget = (widget: WidgetLayoutItem) => {
    if (widget.kind === "timer") {
      const instance = store.state.timers[widget.id] ?? {
        id: widget.id,
        title: widget.title,
        subject: store.state.science.currentSubject,
        countsTowardStudy: widget.id === "timer",
        settings: store.state.timerSettings,
        runtime: store.state.runtime,
      };
      const metrics = computeTimerMetrics(
        instance.settings,
        instance.runtime,
        store.nowMs
      );
      return (
        <TimerWidget
          timerId={widget.id}
          width={widget.width}
          height={widget.height}
          filmMode={store.filmMode}
          timerSettings={instance.settings}
          phase={instance.runtime.phase}
          running={instance.runtime.running}
          pomodoroCycle={instance.runtime.pomodoroCycle}
          displaySeconds={metrics.displaySeconds}
          progress={metrics.progress}
          isCountUp={metrics.isCountUp}
          earnedBreakSeconds={metrics.earnedBreakSeconds}
          companionId={store.state.companionId}
          customCompanionUrl={store.activeCompanionUrl}
          subject={
            widget.id === "timer"
              ? store.state.science.currentSubject
              : instance.subject
          }
          countsTowardStudy={instance.countsTowardStudy}
          isActiveTimer={store.activeTimerId === widget.id}
          hydrationMetrics={store.hydrationMetrics}
          hydrationUnit={store.hydration.unit}
          onLogBreakSip={() =>
            store.logWater(store.hydration.sipPresetMl || 200, "break-prompt")
          }
          onSelectActive={() => store.setActiveTimerId(widget.id)}
          onChangeSubject={(subject) => {
            if (widget.id === "timer") {
              store.updateScience({ currentSubject: subject });
            } else {
              store.updateTimerInstanceSubject(widget.id, subject);
            }
          }}
          onToggleCountsTowardStudy={(enabled) =>
            store.updateTimerInstanceCountsTowardStudy(widget.id, enabled)
          }
          onToggleRunning={() => {
            store.setActiveTimerId(widget.id);
            soundEngine.playUiTap(
              store.state.sound.masterVolume,
              store.state.sound.muted,
              instance.runtime.running ? "pause" : "start"
            );
            store.toggleTimerRunning(widget.id);
          }}
          onReset={() => store.resetTimerInstance(widget.id)}
          onTogglePip={() => {
            store.setActiveTimerId(widget.id);
            void handleTogglePip();
          }}
          onSetMode={(nextMode) => {
            soundEngine.playUiTap(
              store.state.sound.masterVolume,
              store.state.sound.muted,
              "mode"
            );
            store.setTimerInstanceMode(widget.id, nextMode);
          }}
          onSetMarathonDuration={(secs) =>
            store.setTimerInstanceMarathonDuration(widget.id, secs)
          }
          onUpdateSettings={(patch, reset) =>
            store.updateTimerInstanceSettings(widget.id, patch, reset)
          }
          onSwitchPhase={(phase) =>
            store.switchTimerInstancePhase(widget.id, phase)
          }
          onStartEarnedBreak={() =>
            store.startTimerInstanceEarnedBreak(widget.id)
          }
          onFinishStopwatch={() =>
            store.finishTimerInstanceStopwatch(widget.id)
          }
        />
      );
    }

    if (widget.kind === "clock") {
      const clockCfg =
        store.state.clockConfigs.find((c) => c.id === widget.id) ??
        store.state.clockConfigs[0];
      if (!clockCfg) return null;
      return (
        <ClockWidget
          config={clockCfg}
          nowMs={store.nowMs}
          width={widget.width}
          height={widget.height}
          filmMode={store.filmMode}
          canRemove={clockCfg.id !== "clock-primary"}
          onUpdate={store.updateClockConfig}
          onRemove={store.removeExtraClock}
          onEasterEgg={() => {
            setEasterEggSignal((s) => s + 1);
            store.pushToast(
              "Espresso Break Dropped!",
              "You tapped the clock 5 times cleanly. Pets got caffeine zoomies.",
              "celebrate"
            );
          }}
        />
      );
    }

    if (widget.kind === "battery") {
      return (
        <BatteryWidget
          config={store.state.batterySettings}
          telemetry={batteryTelemetry}
          width={widget.width}
          height={widget.height}
          filmMode={store.filmMode}
          onUpdate={store.updateBatterySettings}
        />
      );
    }

    if (widget.kind === "study-anchor") {
      return (
        <StudyAnchorWidget
          science={store.state.science}
          width={widget.width}
          height={widget.height}
          filmMode={store.filmMode}
          onUpdate={store.updateScience}
          onOpenScienceModal={() => setScienceOpen(true)}
        />
      );
    }

    if (widget.kind === "tasks") {
      return (
        <TasksWidget
          tasks={store.state.tasks}
          activeTaskId={store.state.activeTaskId}
          companionId={store.state.companionId}
          customCompanionUrl={store.activeCompanionUrl}
          filmMode={store.filmMode}
          onAddTask={store.addTask}
          onToggleDone={store.toggleTaskDone}
          onDeleteTask={store.deleteTask}
          onPinTask={store.pinTaskToAnchor}
          onAddSubtask={store.addSubtask}
          onToggleSubtask={store.toggleSubtask}
        />
      );
    }

    if (widget.kind === "sound") {
      return (
        <SoundWidget
          sound={store.state.sound}
          audioAssets={audioAssets}
          onUpdateSound={store.updateSound}
          onUploadAudio={(f) => void store.uploadAudioFile(f)}
        />
      );
    }

    if (widget.kind === "companion") {
      const companionVitality =
        store.hydrationShift?.direction === "down"
          ? "dehydrated"
          : store.hydrationMetrics.vitality;
      return (
        <CompanionWidget
          companionId={store.state.companionId}
          customCompanionUrl={store.activeCompanionUrl}
          phase={store.state.runtime.phase}
          running={store.state.runtime.running}
          filmMode={store.filmMode}
          hydrationVitality={companionVitality}
          evolutionStage={store.hydrationMetrics.evolutionStage}
          unlockedSpiritIds={store.hydrationMetrics.unlockedSpiritIds}
          onSelectCompanion={store.setCompanion}
        />
      );
    }

    if (widget.kind === "hydration") {
      return (
        <HydrationBottleWidget
          hydration={store.hydration}
          metrics={store.hydrationMetrics}
          shift={store.hydrationShift}
          width={widget.width}
          height={widget.height}
          filmMode={store.filmMode}
          arrangeMode={arrangeMode}
          reminderDue={Boolean(store.hydrationReminder?.visible)}
          onLogWater={store.logWater}
          onSetTodayMl={store.setWaterTodayMl}
          onSelectSpirit={store.selectWaterSpirit}
          onUndo={store.undoLastWater}
          onUpdateSettings={store.updateHydrationSettings}
          onOpenWaterStyle={() => setHydrationSettingsOpen(true)}
        />
      );
    }

    if (widget.kind === "stats") {
      return (
        <StatsMiniWidget
          logs={store.state.logs}
          dailyArchive={store.state.dailyArchive}
          liveActiveSeconds={
            store.state.runtime.phase === "focus"
              ? Math.floor(store.timerMetrics.liveElapsedMs / 1000)
              : 0
          }
          dailyGoalMinutes={store.state.dailyGoalMinutes}
          width={widget.width}
          height={widget.height}
          filmMode={store.filmMode}
          onOpenAnalytics={() => setScienceOpen(true)}
        />
      );
    }

    if (widget.kind === "notes") {
      const noteValue =
        widget.id === "notes"
          ? store.state.notesText
          : store.state.notesByWidget?.[widget.id] ?? "";
      return (
        <NotesWidget
          widgetId={widget.id}
          notesText={noteValue}
          onChange={(val) => store.updateNotesForWidget(widget.id, val)}
        />
      );
    }

    const qState =
      widget.id === "quote"
        ? { quotes: store.state.quotes, activeIndex: store.state.activeQuoteIndex }
        : store.state.quotesByWidget?.[widget.id] ?? {
            quotes: store.state.quotes,
            activeIndex: 0,
          };

    return (
      <QuoteWidget
        quotes={qState.quotes}
        activeIndex={qState.activeIndex}
        width={widget.width}
        height={widget.height}
        filmMode={store.filmMode}
        onNext={() => store.advanceQuoteForWidget(widget.id)}
        onSaveCustom={(quote) => store.saveCustomQuoteForWidget(widget.id, quote)}
      />
    );
  };

  const soundActiveCount =
    Object.values(store.state.sound.channels).filter((v) => v > 0).length +
    (store.state.sound.customAudioPlaying ? 1 : 0);

  return (
    <div
      style={themeVars}
      data-theme-mode={theme.isDark ? "dark" : "light"}
      data-film-mode={store.filmMode ? "true" : "false"}
      data-fullscreen={isFullscreen ? "true" : "false"}
      className="studio-root relative w-full overflow-x-clip"
    >
      <PaperCraftDefs />
      <a href="#studio-canvas" className="visually-hidden">
        Skip to study studio canvas
      </a>

      <div className="visually-hidden" aria-live="polite">
        {store.liveAnnouncement}
      </div>

      <div className="studio-stage-shell">
        {!(store.filmMode || isFullscreen) && (
          <Link
            href="/"
            aria-label="Back to portfolio"
            title="Back to portfolio"
            className="studio-pill-bar absolute top-[max(12px,env(safe-area-inset-top))] left-3 z-50 inline-flex h-10 w-10 items-center justify-center rounded-full text-white/85 transition-colors hover:text-white sm:top-4 sm:left-4 sm:h-9 sm:w-9"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
          </Link>
        )}

        <BackgroundLayer
          background={store.state.background}
          activeBgUrl={store.activeBgUrl}
          activeBgMime={store.activeBgMime}
          companionId={store.state.companionId}
          customCompanionUrl={store.activeCompanionUrl}
        />

        {/* Companion Toast & Sleep/Close Recovery Notifications */}
        <div
          aria-live="polite"
          className="pointer-events-none fixed bottom-24 left-1/2 z-50 flex w-[min(24rem,calc(100vw-2rem))] -translate-x-1/2 flex-col items-center gap-2 sm:bottom-20 sm:left-auto sm:right-4 sm:w-auto sm:translate-x-0 sm:items-end"
        >
          {store.recoveredPauseNotice && (() => {
            const notice = store.recoveredPauseNotice;
            const loggable = notice.timers.some(
              (rt) => rt.countsTowardStudy && rt.phase === "focus" && rt.elapsedMs >= 60_000
            );
            const first = notice.timers[0];
            const firstParts = first
              ? formatDurationClock(Math.floor(first.elapsedMs / 1000))
              : null;
            const heldClock = firstParts
              ? firstParts.hasHours
                ? `${firstParts.hours}:${firstParts.minutes}:${firstParts.seconds}`
                : `${firstParts.minutes}:${firstParts.seconds}`
              : "";
            const awayText = formatShortDuration(notice.awayMs);
            const summaryLine =
              notice.timers.length === 1 && first
                ? `${first.title} held at ${heldClock} (away ${awayText}).`
                : `${notice.timers.length} timers held safely where you stopped (away ${awayText}).`;
            return (
              <div
                role="status"
                className="studio-panel pointer-events-auto flex max-w-sm flex-col gap-2.5 rounded-2xl px-4 py-3 shadow-xl"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold">
                      {notice.reason === "closed"
                        ? "Paused when window closed"
                        : "Paused while laptop slept"}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug opacity-80">
                      {summaryLine}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={store.dismissRecoveredPause}
                    aria-label="Dismiss recovery notice"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs opacity-70 transition hover:bg-white/10 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2"
                  >
                    x
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={store.resumeRecoveredTimers}
                    className="inline-flex min-h-[32px] items-center rounded-full bg-white/18 px-3 py-1 text-[11px] font-semibold transition hover:bg-white/28 focus-visible:outline-none focus-visible:ring-2"
                  >
                    Resume{notice.timers.length === 1 && heldClock ? ` from ${heldClock}` : ""}
                  </button>
                  {loggable && (
                    <button
                      type="button"
                      onClick={store.logRecoveredTimersAndReset}
                      className="inline-flex min-h-[32px] items-center rounded-full border border-white/20 px-3 py-1 text-[11px] font-medium transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2"
                    >
                      Log & Reset
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
          {store.toasts.map((toast) => {
            const useSpiritArt =
              Boolean(toast.spiritId) ||
              (toast.kind === "celebrate" && !toast.title.toLowerCase().includes("espresso"));
            return (
              <div
                key={toast.id}
                className="studio-paper-slip pointer-events-auto flex max-w-xs items-center gap-3 px-3.5 py-2.5"
              >
                {useSpiritArt ? (
                  <WatercolorChibiSprite
                    spiritId={toast.spiritId ?? store.hydrationMetrics.activeSpirit.id}
                    vitality={
                      store.hydrationMetrics.progressPct >= 100 || toast.kind === "celebrate"
                        ? "blooming"
                        : "hydrated"
                    }
                    size={42}
                    pose={toast.kind === "celebrate" ? "celebrate" : "idle"}
                  />
                ) : (
                  <CompanionScene
                    companionId={store.state.companionId}
                    state={
                      toast.kind === "warning"
                        ? "error"
                        : toast.kind === "celebrate"
                        ? "celebrate"
                        : "focus"
                    }
                    size={38}
                    customUrl={store.activeCompanionUrl}
                  />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold">{toast.title}</p>
                  <p className="text-[11px] leading-snug opacity-80">
                    {toast.message}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <CanvasStage
          widgets={store.state.widgets}
          filmMode={store.filmMode}
          arrangeMode={arrangeMode}
          smartSnap={store.state.snapToGrid}
          canUndo={store.canUndoLayout}
          canRedo={store.canRedoLayout}
          onUndo={store.undoLayout}
          onRedo={store.redoLayout}
          onPushUndoSnapshot={store.pushLayoutUndoSnapshot}
          onStageSizeChange={setStageSize}
          onAddBlueprint={store.addWidgetFromBlueprint}
          onDuplicateWidget={store.duplicateWidget}
          onDeleteWidget={store.deleteWidgetInstance}
          onUpdateWidget={store.updateWidget}
          onRenameWidget={store.renameWidget}
          onUpdateWidgetAppearance={store.updateWidgetAppearance}
          onApplyAppearanceToAll={store.applyWidgetAppearanceToAll}
          onBringToFront={store.bringWidgetToFront}
          onSendToBack={store.sendWidgetToBack}
          onSetPreset={store.setWidgetSizePreset}
          onDockWidget={store.dockWidget}
          onRecoverOffscreen={store.recoverOffscreen}
          onToggleSnap={() =>
            store.setState((prev) => ({ ...prev, snapToGrid: !prev.snapToGrid }))
          }
          onExitArrange={handleExitArrange}
          hydration={store.hydration}
          onUpdateHydrationSettings={store.updateHydrationSettings}
          onOpenHydrationSettings={() => setHydrationSettingsOpen(true)}
          renderWidget={renderWidget}
        />

        <RoamingCompanions
          activeCompanions={
            store.state.timerSettings.visualStyle === "companion-ring"
              ? store.state.activeCompanions.filter((id) => id !== store.state.companionId)
              : Array.from(new Set([store.state.companionId, ...store.state.activeCompanions]))
          }
          companionState={
            store.state.runtime.phase !== "focus"
              ? "break"
              : store.state.runtime.running
              ? "focus"
              : store.timerMetrics.displaySeconds === 0 &&
                !store.timerMetrics.isCountUp
              ? "celebrate"
              : "paused"
          }
          customCompanionUrl={store.activeCompanionUrl}
          followCursor={store.state.followCursor}
          showBiomes={store.state.showCompanionBiomes}
          allowWidgetNudging={store.state.allowWidgetNudging}
          dialogueOpacity={store.state.companionDialogueOpacity}
          tossSignal={tossSignal}
          easterEggSignal={easterEggSignal}
          hydrationSignal={store.hydrationCelebrationSignal}
          hydrationShift={store.hydrationShift}
          hydrationVitality={store.hydrationMetrics.vitality}
          hydrationEvolutionStage={store.hydrationMetrics.evolutionStage}
          dropPropRequest={dropPropRequest}
          onNudgeWidget={store.nudgeWidget}
          onEcosystemUpdate={handleEcosystemUpdate}
          onUnlockEasterEgg={(title, message) =>
            store.pushToast(title, message, "celebrate")
          }
          disabled={customizerOpen || scienceOpen || accountOpen || foodOpen || store.showRecallModal}
        />

        <StudioDock
          filmMode={store.filmMode}
          isFullscreen={isFullscreen}
          arrangeMode={arrangeMode}
          muted={store.state.sound.muted}
          soundActiveCount={soundActiveCount}
          batteryTelemetry={batteryTelemetry}
          followCursor={store.state.followCursor}
          todayHoursLabel={todayHoursLabel}
          user={store.user}
          companionId={store.state.companionId}
          activeCompanions={store.state.activeCompanions}
          customCompanionUrl={store.activeCompanionUrl}
          widgets={store.state.widgets}
          petStories={petStories}
          petStatuses={petStatuses}
          onDropProp={handleDropProp}
          onToggleFilmMode={() => store.setFilmMode((f) => !f)}
          onToggleFullscreen={() => void toggleFullscreen()}
          onToggleArrangeMode={() => setArrangeMode((a) => !a)}
          onAddBlueprint={(tid) => store.addWidgetFromBlueprint(tid, stageSize)}
          onTossToy={() => setTossSignal((s) => s + 1)}
          onToggleFollowCursor={store.toggleFollowCursor}
          onToggleWidget={(id) => {
            const curr = store.state.widgets.find((w) => w.id === id);
            if (!curr) return;
            const resolved = normalizedCenterToPixels(curr, stageSize);
            store.updateWidget(id, { visible: !resolved.visible }, stageSize);
          }}
          onOpenCustomizer={() => setCustomizerOpen(true)}
          onOpenHydrationSettings={() => setHydrationSettingsOpen(true)}
          onOpenScience={() => setScienceOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onOpenAccount={() => setAccountOpen(true)}
          onOpenFoodSupport={() => setFoodOpen(true)}
          hydration={store.hydration}
          hydrationMetrics={store.hydrationMetrics}
          hydrationShift={store.hydrationShift}
          hydrationReminderDue={Boolean(store.hydrationReminder?.visible)}
          onLogWater={store.logWater}
          onSetWaterTodayMl={store.setWaterTodayMl}
          onSelectWaterSpirit={store.selectWaterSpirit}
          onUndoWater={store.undoLastWater}
          onSnoozeHydration={() => store.snoozeHydrationReminder(25)}
        />

        <SpiritScreenAtmosphere
          spiritId={store.hydrationMetrics.activeSpirit.id}
          evolutionStage={store.hydrationMetrics.evolutionStage}
          progressPct={store.hydrationMetrics.rawPct}
          enabled={store.hydration.spiritAtmosphereEnabled !== false}
          filmMode={store.filmMode}
        />

        <MinimalHydrationEdge
          visible={!store.filmMode}
          bottleWidgetVisible={store.state.widgets.some(
            (w) => w.kind === "hydration" && w.visible
          )}
          hydration={store.hydration}
          metrics={store.hydrationMetrics}
          shift={store.hydrationShift}
          reminderDue={Boolean(store.hydrationReminder?.visible)}
          onLogWater={store.logWater}
          onSetTodayMl={store.setWaterTodayMl}
          onSelectSpirit={store.selectWaterSpirit}
          onUndoWater={store.undoLastWater}
          onToggleBottleWidget={() => {
            const curr = store.state.widgets.find((w) => w.kind === "hydration");
            if (curr) {
              store.updateWidget(curr.id, { visible: !curr.visible });
            } else {
              store.addWidgetFromBlueprint("hydration", stageSize);
            }
          }}
          onOpenHydrationSettings={() => setHydrationSettingsOpen(true)}
        />
      </div>

      <StudioCustomizerDialog
        open={customizerOpen}
        onClose={() => setCustomizerOpen(false)}
        state={store.state}
        mediaAssets={store.mediaAssets}
        customFont={store.customFont}
        activeCompanionUrl={store.activeCompanionUrl}
        mediaBusy={store.mediaBusy}
        onUpdateWidget={store.updateWidget}
        onUpdateWidgetAppearance={store.updateWidgetAppearance}
        onApplyAppearanceToAll={store.applyWidgetAppearanceToAll}
        onAddBlueprint={(tid) => store.addWidgetFromBlueprint(tid, stageSize)}
        onDuplicateWidget={(id) => store.duplicateWidget(id, stageSize)}
        onDeleteWidget={store.deleteWidgetInstance}
        onRenameWidget={store.renameWidget}
        onUpdateTimerCountsTowardStudy={store.updateTimerInstanceCountsTowardStudy}
        onToggleSnap={() =>
          store.setState((prev) => ({ ...prev, snapToGrid: !prev.snapToGrid }))
        }
        onResetLayout={() => store.resetCanvasLayout()}
        onApplyScenePreset={store.applyScenePreset}
        onExportJson={store.exportSceneJson}
        onImportJson={store.importSceneJson}
        onSetTheme={store.setTheme}
        onSetFont={store.setFontChoice}
        onSetCompanion={store.setCompanion}
        onToggleActiveCompanion={store.toggleActiveCompanion}
        onToggleFollowCursor={store.toggleFollowCursor}
        onToggleBiomes={store.toggleCompanionBiomes}
        onToggleWidgetNudging={store.toggleWidgetNudging}
        onSetDialogueOpacity={store.setDialogueOpacity}
        onDropProp={handleDropProp}
        onTossToy={() => setTossSignal((s) => s + 1)}
        onUpdateBackground={store.updateBackground}
        onUpdateBatterySettings={store.updateBatterySettings}
        onUpdateTimerSettings={store.updateTimerSettings}
        onUpdateHydrationSettings={store.updateHydrationSettings}
        hydrationMetrics={store.hydrationMetrics}
        onSelectWaterSpirit={store.selectWaterSpirit}
        onUpdateSciencePrompt={(enabled) =>
          store.updateScience({ promptRecallOnComplete: enabled })
        }
        onUploadBg={(f) => void store.uploadBackgroundFile(f)}
        onUploadCompanion={(f) => void store.uploadCompanionFile(f)}
        onUploadFont={(f) => void store.uploadCustomFontFile(f)}
        onRemoveCustomFont={() => void store.removeCustomFont()}
        onRemoveAsset={(id) => void store.removeMediaAsset(id)}
      />

      <ScienceAnalyticsDialog
        open={scienceOpen}
        onClose={() => setScienceOpen(false)}
        logs={store.state.logs}
        dailyArchive={store.state.dailyArchive}
        dailyGoalMinutes={store.state.dailyGoalMinutes}
        hydration={store.hydration}
        hydrationMetrics={store.hydrationMetrics}
        companionId={store.state.companionId}
        customCompanionUrl={store.activeCompanionUrl}
        onSetDailyGoal={(mins) =>
          store.setState((prev) => ({ ...prev, dailyGoalMinutes: mins }))
        }
        onApplyMethodMode={store.setTimerMode}
      />

      <HydrationNudgeOverlay
        open={Boolean(store.hydrationReminder?.visible) && !store.showRecallModal}
        reason={store.hydrationReminder?.reason ?? "break-window"}
        focusMinutesSinceSip={store.hydrationReminder?.focusMinutesSinceSip ?? 25}
        hydration={store.hydration}
        metrics={store.hydrationMetrics}
        hydrationShift={store.hydrationShift}
        companionId={store.state.companionId}
        customCompanionUrl={store.activeCompanionUrl}
        onLogSip={(ml) => store.logWater(ml, "break-prompt")}
        onSetWaterTodayMl={(ml) => store.setWaterTodayMl(ml, "break-prompt")}
        onSnooze={(mins) => store.snoozeHydrationReminder(mins)}
        onAcknowledgeAlreadyDrank={store.acknowledgeHydrationCheckIn}
        onDismiss={store.dismissHydrationReminder}
      />

      <ActiveRecallModal
        open={store.showRecallModal}
        companionId={store.state.companionId}
        customCompanionUrl={store.activeCompanionUrl}
        activeSpiritId={store.hydrationMetrics.activeSpirit.id}
        spiritName={store.hydrationMetrics.activeSpirit.name}
        hydrationVitality={
          store.hydrationMetrics.progressPct >= 100 ? "blooming" : "hydrated"
        }
        subject={
          store.pendingRecallLog?.subject ?? store.state.science.currentSubject
        }
        durationSeconds={store.pendingRecallLog?.durationSeconds ?? 1500}
        initialHook={store.state.science.zeigarnikHook}
        onSubmit={store.submitRecallModal}
        onSkip={store.skipRecallModal}
        onOpenFoodSupport={() => {
          store.skipRecallModal();
          setFoodOpen(true);
        }}
      />

      <HydrationSettingsDialog
        open={hydrationSettingsOpen}
        onClose={() => setHydrationSettingsOpen(false)}
        hydration={store.hydration}
        metrics={store.hydrationMetrics}
        shift={store.hydrationShift}
        bottleWidgetVisible={store.state.widgets.some(
          (w) => w.kind === "hydration" && w.visible
        )}
        signedIn={Boolean(store.user)}
        onSetWaterTodayMl={store.setWaterTodayMl}
        onUpdateSettings={store.updateHydrationSettings}
        onSelectSpirit={store.selectWaterSpirit}
        onToggleBottleWidget={() => {
          const curr = store.state.widgets.find((w) => w.kind === "hydration");
          if (curr) {
            store.updateWidget(curr.id, { visible: !curr.visible });
          } else {
            store.addWidgetFromBlueprint("hydration", stageSize);
          }
        }}
        onTestNudge={store.triggerHydrationNudgePreview}
        onOpenLeaderboardCard={() => setAccountOpen(true)}
      />

      <AccountLeaderboardDialog
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        user={store.user}
        authBusy={store.authBusy}
        syncStatus={store.syncStatus}
        lastSyncedAtMs={store.lastSyncedAtMs}
        shareToLeaderboard={store.shareToLeaderboard}
        logs={store.state.logs}
        dailyArchive={store.state.dailyArchive}
        hydrationMetrics={store.hydrationMetrics}
        onUpdateProfileCosmetics={store.updateProfileCosmetics}
        onSignIn={store.signInWithGoogle}
        onSignOut={store.signOutUser}
        onSyncNow={async () => {
          const ok = await store.syncNow();
          store.pushToast(
            ok ? "Cloud Synced" : "Sync Unavailable",
            ok
              ? "Your latest studio workspace has been saved."
              : "Kept locally in your browser; retry when online.",
            ok ? "info" : "warning"
          );
        }}
        onToggleShareToLeaderboard={store.toggleShareToLeaderboard}
        onPostLatestSession={store.postLatestToLeaderboard}
        activeRunningSeconds={
          store.state.runtime.phase === "focus"
            ? Math.floor(store.timerMetrics.liveElapsedMs / 1000)
            : 0
        }
        onPostRunningBlock={store.postRunningTimerToLeaderboard}
        onOpenFoodSupport={() => setFoodOpen(true)}
        onDeleteAccount={store.deleteAccountData}
      />

      <StudioDialog
        open={foodOpen}
        onClose={() => setFoodOpen(false)}
        title="Buy me some food"
        subtitle="GPay / UPI support directly for Parth Khansali (zero third-party platform fees)."
      >
        <GPaySupportCard variant="studio" />
      </StudioDialog>

      <StudioDialog
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        title="Studio Controls & Keyboard Shortcuts"
        subtitle="Designed for clean camera recording and fast keyboard control."
      >
        <div className="grid gap-2 text-xs sm:grid-cols-2">
          {[
            ["Space", "Start or Pause active timer"],
            ["F", "Enter or leave Fullscreen"],
            ["Shift + F", "Borderless Fullscreen (no UI)"],
            ["H", "Hide UI chrome cleanly"],
            ["E", "Toggle Arrange Mode (drag & resize anything)"],
            ["Ctrl / Cmd + Z", "Undo canvas layout change"],
            ["Alt (hold)", "Bypass smart snapping while dragging"],
            ["Esc", "Deselect widget or exit Arrange Mode"],
            ["T", "Toss a ball for your study companions"],
            ["R", "Reset current timer block"],
            ["M", "Mute / Unmute ambient soundscapes"],
            ["Arrow Keys", "Move focused widget in Arrange Mode"],
            ["?", "Open or close this shortcuts guide"],
          ].map(([key, desc]) => (
            <div
              key={key}
              className="flex items-center justify-between rounded-xl border border-[var(--st-border)] bg-black/20 px-3 py-2"
            >
              <span className="opacity-85">{desc}</span>
              <kbd className="rounded-lg border border-[var(--st-border)] bg-black/40 px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--st-accent)]">
                {key}
              </kbd>
            </div>
          ))}
        </div>
      </StudioDialog>
    </div>
  );
}
