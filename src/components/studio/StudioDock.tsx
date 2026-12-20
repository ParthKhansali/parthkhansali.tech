"use client";

import { useEffect, useRef, useState } from "react";
import { BlurIconSwap } from "@/components/ui/BlurIconSwap";
import { CompanionScene } from "@/components/studio/companions/CompanionScene";
import { WatercolorChibiSprite } from "@/components/studio/WatercolorChibiArt";
import {
  HydrationEvolutionLadder,
  WateryProgressBar,
} from "@/components/studio/WateryProgressBar";
import { WidgetAddMenu } from "@/components/studio/WidgetAddMenu";
import {
  ArrangeIcon,
  BallIcon,
  BatteryStateIcon,
  BrainIcon,
  ClockIcon,
  CoffeeBowlIcon,
  CursorIcon,
  EyeIcon,
  EyeOffIcon,
  FullscreenEnterIcon,
  FullscreenExitIcon,
  KeyboardIcon,
  LayoutGridIcon,
  ListCheckIcon,
  MuteIcon,
  PawIcon,
  PencilIcon,
  PlusIcon,
  SlidersIcon,
  SparklesIcon,
  TrophyIcon,
  VolumeIcon,
  VolumeLowIcon,
  WaterVesselIcon,
} from "@/components/studio/StudyIcons";
import {
  computeSpiritDisplayVitality,
  formatWaterVolume,
  type HydrationMetrics,
  WATER_SPIRIT_CATALOG,
} from "@/lib/studio/hydration";
import type { LiveBatterySnapshot } from "@/components/studio/widgets/BatteryWidget";
import type { LoungeUser } from "@/lib/lounge";
import type {
  PetStatusSummary,
  SimStoryEntry,
  WorldPropId,
} from "@/lib/studio/companionSimEngine";
import type {
  CompanionId,
  HydrationLogEntry,
  HydrationShiftEvent,
  HydrationState,
  WaterSpiritId,
  WidgetLayoutItem,
} from "@/types/studio";

interface StudioDockProps {
  filmMode: boolean;
  isFullscreen: boolean;
  arrangeMode: boolean;
  muted: boolean;
  soundActiveCount: number;
  batteryTelemetry: LiveBatterySnapshot;
  followCursor: boolean;
  todayHoursLabel: string;
  user: LoungeUser | null;
  companionId: CompanionId;
  activeCompanions: CompanionId[];
  customCompanionUrl: string | null;
  widgets: WidgetLayoutItem[];
  petStories: SimStoryEntry[];
  petStatuses: PetStatusSummary[];
  onDropProp: (prop: WorldPropId) => void;
  onToggleFilmMode: () => void;
  onToggleFullscreen: () => void;
  onToggleArrangeMode: () => void;
  onAddBlueprint: (templateId: string) => void;
  onTossToy: () => void;
  onToggleFollowCursor: () => void;
  onToggleWidget: (id: string) => void;
  onOpenCustomizer: () => void;
  onOpenHydrationSettings: () => void;
  onOpenScience: () => void;
  onOpenShortcuts: () => void;
  onOpenAccount: () => void;
  onOpenFoodSupport: () => void;
  hydration: HydrationState;
  hydrationMetrics: HydrationMetrics;
  hydrationShift?: HydrationShiftEvent | null;
  hydrationReminderDue: boolean;
  onLogWater: (deltaMl: number, source: HydrationLogEntry["source"]) => void;
  onSetWaterTodayMl: (targetMl: number, source?: HydrationLogEntry["source"]) => void;
  onSelectWaterSpirit: (id: WaterSpiritId) => void;
  onUndoWater: () => void;
  onSnoozeHydration: () => void;
}

function WidgetRowIcon({
  widget,
  muted,
  soundActiveCount,
  batteryTelemetry,
}: {
  widget: WidgetLayoutItem;
  muted: boolean;
  soundActiveCount: number;
  batteryTelemetry: LiveBatterySnapshot;
}) {
  if (widget.kind === "battery") {
    return (
      <BatteryStateIcon
        levelPct={batteryTelemetry.levelPct}
        charging={batteryTelemetry.activelyCharging}
        unavailable={!batteryTelemetry.supported}
        className="h-3.5 w-3.5 opacity-80"
      />
    );
  }
  if (widget.kind === "clock" || widget.kind === "timer") {
    return <ClockIcon className="h-3.5 w-3.5 opacity-75" />;
  }
  if (widget.kind === "tasks") {
    return <ListCheckIcon done={widget.visible} className="h-3.5 w-3.5 opacity-75" />;
  }
  if (widget.kind === "sound") {
    if (muted) return <MuteIcon className="h-3.5 w-3.5 text-rose-400" />;
    if (soundActiveCount > 0) return <VolumeIcon className="h-3.5 w-3.5 opacity-85" />;
    return <VolumeLowIcon className="h-3.5 w-3.5 opacity-75" />;
  }
  if (widget.kind === "notes") {
    return <PencilIcon className="h-3.5 w-3.5 opacity-75" />;
  }
  if (widget.kind === "companion") {
    return <PawIcon active={widget.visible} className="h-3.5 w-3.5 opacity-75" />;
  }
  if (widget.kind === "hydration") {
    return <WaterVesselIcon fillPct={65} className="h-3.5 w-3.5 text-sky-400" />;
  }
  if (widget.kind === "stats" || widget.kind === "study-anchor") {
    return <BrainIcon className="h-3.5 w-3.5 opacity-75" />;
  }
  return <SparklesIcon className="h-3.5 w-3.5 opacity-75" />;
}

export function StudioDock({
  filmMode,
  isFullscreen,
  arrangeMode,
  muted,
  soundActiveCount,
  batteryTelemetry,
  followCursor,
  todayHoursLabel,
  user,
  companionId,
  activeCompanions,
  customCompanionUrl,
  widgets,
  petStories,
  petStatuses,
  onDropProp,
  onToggleFilmMode,
  onToggleFullscreen,
  onToggleArrangeMode,
  onAddBlueprint,
  onTossToy,
  onToggleFollowCursor,
  onToggleWidget,
  onOpenCustomizer,
  onOpenHydrationSettings,
  onOpenScience,
  onOpenShortcuts,
  onOpenAccount,
  onOpenFoodSupport,
  hydration,
  hydrationMetrics,
  hydrationShift,
  hydrationReminderDue,
  onLogWater,
  onSetWaterTodayMl,
  onSelectWaterSpirit,
  onUndoWater,
  onSnoozeHydration,
}: StudioDockProps) {
  const [widgetsMenuOpen, setWidgetsMenuOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [waterMenuOpen, setWaterMenuOpen] = useState(false);
  const [sanctuaryExpanded, setSanctuaryExpanded] = useState(false);
  const [storyMenuOpen, setStoryMenuOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const storyContainerRef = useRef<HTMLDivElement | null>(null);
  const mobileBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!widgetsMenuOpen && !storyMenuOpen && !addMenuOpen && !waterMenuOpen && !mobileMoreOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        (widgetsMenuOpen || addMenuOpen || waterMenuOpen) &&
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setWidgetsMenuOpen(false);
        setAddMenuOpen(false);
        setWaterMenuOpen(false);
      }
      if (
        storyMenuOpen &&
        storyContainerRef.current &&
        !storyContainerRef.current.contains(e.target as Node)
      ) {
        setStoryMenuOpen(false);
      }
      if (
        mobileMoreOpen &&
        mobileBarRef.current &&
        !mobileBarRef.current.contains(e.target as Node)
      ) {
        setMobileMoreOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setWidgetsMenuOpen(false);
        setAddMenuOpen(false);
        setWaterMenuOpen(false);
        setStoryMenuOpen(false);
        setMobileMoreOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [widgetsMenuOpen, storyMenuOpen, addMenuOpen, waterMenuOpen, mobileMoreOpen]);

  // True borderless mode: zero visible controls during clean recordings unless hovered directly
  if (filmMode) {
    return (
      <div className="fixed right-3 bottom-3 z-50 opacity-0 transition-opacity duration-200 hover:opacity-100 focus-within:opacity-100">
        <div className="studio-pill-bar flex items-center gap-1 rounded-full p-1 text-white">
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? "Exit Fullscreen (F)" : "Enter Fullscreen (F)"}
            title={isFullscreen ? "Exit Fullscreen (F)" : "Fullscreen (F)"}
            className="studio-icon-btn !min-h-7 !min-w-7 !rounded-full"
          >
            <BlurIconSwap
              active={isFullscreen}
              activeIcon={<FullscreenExitIcon className="h-3.5 w-3.5 text-[var(--st-accent)]" />}
              inactiveIcon={<FullscreenEnterIcon className="h-3.5 w-3.5" />}
            />
          </button>
          <button
            type="button"
            onClick={onToggleFilmMode}
            aria-label="Exit Borderless Clean Mode (Shortcut H)"
            className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium hover:bg-white/10"
          >
            <EyeIcon className="h-3.5 w-3.5" />
            <span>Show UI (H)</span>
          </button>
        </div>
      </div>
    );
  }

  const tasksOpen = widgets.find((w) => w.id === "tasks")?.visible ?? false;
  const soundOpen = widgets.find((w) => w.id === "sound")?.visible ?? false;
  const notesOpen = widgets.find((w) => w.id === "notes")?.visible ?? false;
  const batteryOpen = widgets.find((w) => w.id === "battery")?.visible ?? false;
  const bottleOpen = widgets.find((w) => w.id === "hydration")?.visible ?? false;

  return (
    <>
    {/* Clean Unified Mobile Dock (< 768px): 5 spacious 44px+ labeled controls + More sheet */}
    <div
      ref={mobileBarRef}
      className="pointer-events-none fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-50 flex flex-col items-center px-3 md:hidden"
    >
      {mobileMoreOpen && (
        <div
          role="dialog"
          aria-label="More studio tools"
          className="studio-panel-solid kx-origin-menu kx-mask-reveal origin-bottom pointer-events-auto mb-2.5 max-h-[72dvh] w-full max-w-sm overflow-y-auto rounded-3xl p-3.5 text-xs shadow-2xl"
        >
          <div className="mb-2.5 flex items-center justify-between px-1">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] opacity-70">
                Studio Menu
              </p>
              <p className="mt-0.5 text-[11px] opacity-60">
                {todayHoursLabel} focused today · {formatWaterVolume(hydrationMetrics.todayMl, hydration.unit)} water
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMobileMoreOpen(false)}
              aria-label="Close studio menu"
              className="kx-fitts-hit inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--st-border)] bg-[var(--st-card-well)] text-sm opacity-80"
            >
              ×
            </button>
          </div>

          {/* Primary Tools Grid */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onOpenCustomizer();
                setMobileMoreOpen(false);
              }}
              className="flex min-h-12 items-center gap-2.5 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-3 text-left font-medium"
            >
              <SlidersIcon className="h-4 w-4 shrink-0 text-[var(--st-accent)]" />
              <span>Customize</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleWidget("notes");
                setMobileMoreOpen(false);
              }}
              className={`flex min-h-12 items-center gap-2.5 rounded-2xl border px-3 text-left font-medium transition ${
                notesOpen
                  ? "border-[var(--st-accent)] bg-[var(--st-accent)]/15 text-[var(--st-accent)]"
                  : "border-[var(--st-border)] bg-[var(--st-card-well)]"
              }`}
            >
              <PencilIcon className="h-4 w-4 shrink-0" />
              <span>Notes</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenScience();
                setMobileMoreOpen(false);
              }}
              className="flex min-h-12 items-center gap-2.5 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-3 text-left font-medium"
            >
              <BrainIcon className="h-4 w-4 shrink-0 text-[var(--st-secondary)]" />
              <span>Stats</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenHydrationSettings();
                setMobileMoreOpen(false);
              }}
              className="flex min-h-12 items-center gap-2.5 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-3 text-left font-medium"
            >
              <WaterVesselIcon fillPct={65} className="h-4 w-4 shrink-0 text-sky-400" />
              <span>Water Goal</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleFilmMode();
                setMobileMoreOpen(false);
              }}
              className="flex min-h-12 items-center gap-2.5 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-3 text-left font-medium"
            >
              <EyeOffIcon className="h-4 w-4 shrink-0" />
              <span>Clean View</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleArrangeMode();
                setMobileMoreOpen(false);
              }}
              className={`flex min-h-12 items-center gap-2.5 rounded-2xl border px-3 text-left font-medium ${
                arrangeMode
                  ? "border-[var(--st-accent)] bg-[var(--st-accent)]/15 text-[var(--st-accent)]"
                  : "border-[var(--st-border)] bg-[var(--st-card-well)]"
              }`}
            >
              <ArrangeIcon active={arrangeMode} className="h-4 w-4 shrink-0" />
              <span>{arrangeMode ? "Done Layout" : "Arrange"}</span>
            </button>
          </div>

          {/* Support / Donation (Always reachable on mobile) */}
          <button
            type="button"
            onClick={() => {
              setMobileMoreOpen(false);
              onOpenFoodSupport();
            }}
            className="mt-2.5 flex min-h-12 w-full items-center justify-between rounded-2xl border border-[var(--st-accent)]/40 bg-[var(--st-accent)]/14 px-3.5 text-left font-semibold text-[var(--st-ink)]"
          >
            <span className="inline-flex items-center gap-2.5">
              <CoffeeBowlIcon className="h-4 w-4 shrink-0 text-[var(--st-accent)]" />
              <span>Buy me some food</span>
            </span>
            <span className="text-[10.5px] font-medium opacity-75">GPay / UPI</span>
          </button>

          {/* Compact Secondary Toggles */}
          <div className="mt-2.5 flex flex-col divide-y divide-white/[0.06] rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-2">
            {widgets
              .filter((w) => w.kind !== "battery" && w.id !== "timer")
              .map((w) => {
                const mobileVis =
                  w.mobile?.visible ??
                  (w.id === "clock-primary" || w.id === "quote" || w.id === "hydration"
                    ? false
                    : w.visible);
                return (
                <button
                  key={w.id}
                  type="button"
                  role="switch"
                  aria-checked={mobileVis}
                  onClick={() => onToggleWidget(w.id)}
                  className="flex min-h-11 items-center justify-between px-1.5 text-[11.5px]"
                >
                  <span className="inline-flex items-center gap-2">
                    <WidgetRowIcon
                      widget={w}
                      muted={muted}
                      soundActiveCount={soundActiveCount}
                      batteryTelemetry={batteryTelemetry}
                    />
                    <span>{w.title}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`kx-toggle-switch relative inline-flex h-4 w-7 items-center rounded-full border transition-colors ${
                      mobileVis
                        ? "border-transparent bg-[var(--st-accent)]"
                        : "border-white/20 bg-white/10"
                    }`}
                  >
                    <span
                      className={`inline-block h-2.5 w-2.5 rounded-full transition-transform ${
                        mobileVis
                          ? "translate-x-[15px] bg-[var(--st-on-accent)]"
                          : "translate-x-[2px] bg-white/80"
                      }`}
                    />
                  </span>
                </button>
                );
              })}
          </div>

          {/* Optional Pet Actions tucked cleanly at bottom */}
          {activeCompanions.length > 0 && (
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onDropProp("treat");
                  setMobileMoreOpen(false);
                }}
                className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] text-[11px] font-medium"
              >
                <PawIcon active={false} className="h-3.5 w-3.5" />
                <span>Drop Snack</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onTossToy();
                  setMobileMoreOpen(false);
                }}
                className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] text-[11px] font-medium"
              >
                <BallIcon className="h-3.5 w-3.5" />
                <span>Toss Ball</span>
              </button>
            </div>
          )}
        </div>
      )}

      <nav
        aria-label="Mobile studio controls"
        className="studio-pill-bar pointer-events-auto grid w-full max-w-sm grid-cols-5 items-center gap-0.5 rounded-2xl px-1.5 py-1 text-white shadow-2xl"
      >
        <button
          type="button"
          onClick={() => onToggleWidget("tasks")}
          aria-pressed={tasksOpen}
          className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium transition ${
            tasksOpen ? "bg-white/16 text-[var(--st-accent)]" : "opacity-85"
          }`}
        >
          <ListCheckIcon done={tasksOpen} className="h-[18px] w-[18px]" />
          <span>Tasks</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleWidget("sound")}
          aria-pressed={soundOpen}
          className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium transition ${
            soundOpen ? "bg-white/16 text-[var(--st-accent)]" : "opacity-85"
          }`}
        >
          <BlurIconSwap
            active={muted}
            activeIcon={<MuteIcon className="h-[18px] w-[18px] text-rose-400" />}
            inactiveIcon={
              soundActiveCount > 0 ? (
                <VolumeIcon className="h-[18px] w-[18px] text-[var(--st-accent)]" />
              ) : (
                <VolumeLowIcon className="h-[18px] w-[18px]" />
              )
            }
          />
          <span>Sound</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileMoreOpen(false);
            onToggleFullscreen();
          }}
          aria-pressed={isFullscreen}
          aria-label={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
          className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium transition ${
            isFullscreen ? "bg-white/16 text-[var(--st-accent)]" : "opacity-85"
          }`}
        >
          <BlurIconSwap
            active={isFullscreen}
            activeIcon={<FullscreenExitIcon className="h-[18px] w-[18px] text-[var(--st-accent)]" />}
            inactiveIcon={<FullscreenEnterIcon className="h-[18px] w-[18px]" />}
          />
          <span>{isFullscreen ? "Exit" : "Full"}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileMoreOpen(false);
            onOpenAccount();
          }}
          className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium opacity-90 transition active:bg-white/12"
        >
          <TrophyIcon className="h-[18px] w-[18px] text-[var(--st-accent)]" />
          <span>Board</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileMoreOpen((o) => !o)}
          aria-expanded={mobileMoreOpen}
          className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium transition ${
            mobileMoreOpen ? "bg-[var(--st-accent)] text-[var(--st-on-accent)] font-semibold" : "opacity-85"
          }`}
        >
          <LayoutGridIcon className="h-[18px] w-[18px]" />
          <span>More</span>
        </button>
      </nav>
    </div>

    {/* Desktop / Tablet Dual-Cluster Dock (>= 768px) */}
    <div className="pointer-events-none absolute inset-x-4 bottom-4 z-50 hidden items-center justify-between gap-1.5 md:flex">
      {/* Bottom-Left Quiet Utility Cluster */}
      <div
        ref={menuContainerRef}
        className="pointer-events-auto relative flex items-center"
      >
        {waterMenuOpen && (() => {
          const liveVitality = computeSpiritDisplayVitality(
            hydration,
            hydrationMetrics.progressPct,
            {
              reminderDue: hydrationReminderDue,
              isDecreasing: hydrationShift?.direction === "down",
            }
          );
          const spirit = hydrationMetrics.activeSpirit;
          const statusLabel =
            liveVitality === "blooming"
              ? "Flourishing Goal!"
              : hydrationShift?.direction === "down"
              ? "Intake dipped — top up"
              : liveVitality === "dehydrated"
              ? "Good moment for a sip"
              : hydrationMetrics.todayMl === 0
              ? "Resting beside you"
              : `${hydrationMetrics.rawPct}% toward goal`;
          return (
            <div
              role="dialog"
              aria-label="Quick hydration log and spirit sanctuary"
              className="studio-paper-slip kx-origin-menu kx-mask-reveal origin-bottom-left absolute bottom-12 left-0 z-50 w-80 max-w-[calc(100vw-1rem)] p-3 text-xs"
            >
              <div className="flex items-center gap-2.5 border-b border-[var(--st-border)] pb-2.5">
                <WatercolorChibiSprite
                  spiritId={spirit.id}
                  vitality={liveVitality}
                  evolutionStage={hydrationMetrics.evolutionStage}
                  progressPct={hydrationMetrics.rawPct}
                  atmosphereEnabled={hydration.spiritAtmosphereEnabled !== false}
                  showTree
                  size={56}
                  pose={
                    liveVitality === "blooming"
                      ? "celebrate"
                      : liveVitality === "dehydrated"
                      ? "sleep"
                      : "idle"
                  }
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="studio-display truncate text-xs font-bold leading-tight">
                      {hydrationReminderDue ? "Sip Window Open" : spirit.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleWidget("hydration");
                        setWaterMenuOpen(false);
                      }}
                      className="studio-sketch-btn shrink-0 border-[var(--st-border)] bg-[var(--st-card-well)] px-2 py-0.5 text-[10px] font-semibold hover:border-[var(--st-accent)]"
                    >
                      {bottleOpen ? "Hide Vessel" : "Show Vessel"}
                    </button>
                  </div>
                  <p className="studio-digit mt-0.5 text-xs font-bold">
                    {formatWaterVolume(hydrationMetrics.todayMl, hydration.unit)} /{" "}
                    {formatWaterVolume(hydrationMetrics.goalMl, hydration.unit)} ({hydrationMetrics.rawPct}%)
                  </p>
                  <p className="text-[10px] opacity-75">
                    {statusLabel} · {hydrationMetrics.evolutionTitle}
                  </p>
                </div>
              </div>

              <div className="my-2.5 space-y-2">
                <WateryProgressBar
                  hydration={hydration}
                  metrics={hydrationMetrics}
                  shift={hydrationShift}
                  onSetTodayMl={onSetWaterTodayMl}
                />
                <HydrationEvolutionLadder
                  hydration={hydration}
                  metrics={hydrationMetrics}
                  compact
                />
                <p className="text-center text-[10px] opacity-65">
                  Drag left to adjust down, right to splash &amp; grow
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onLogWater(150, "quick-sip")}
                  className="studio-sketch-btn flex-1 border-[var(--st-border)] bg-[var(--st-card-well)] px-2 py-1.5 text-[11px] font-semibold hover:border-[var(--st-accent)]"
                >
                  +150 ml
                </button>
                <button
                  type="button"
                  onClick={() => onLogWater(250, "quick-sip")}
                  className="studio-sketch-btn flex-1 border-[var(--st-border)] bg-[var(--st-card-well)] px-2 py-1.5 text-[11px] font-bold hover:border-[var(--st-accent)]"
                >
                  +250 ml
                </button>
                <button
                  type="button"
                  onClick={() => onLogWater(hydrationMetrics.vesselMl, "quick-sip")}
                  className="studio-sketch-btn flex-1 border-transparent bg-[var(--st-accent)] px-2 py-1.5 text-[11px] font-bold text-[var(--st-on-accent)] transition hover:brightness-105"
                >
                  +{hydrationMetrics.vesselMl >= 1000 ? "1L" : `${hydrationMetrics.vesselMl}`}
                </button>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-2.5 py-1.5 text-[10px]">
                <span className="truncate font-medium">
                  {hydrationMetrics.nextLockedSpirit
                    ? `Next: ${hydrationMetrics.nextLockedSpirit.spirit.name} (${hydrationMetrics.totalGoalsCompleted}/${hydrationMetrics.nextLockedSpirit.spirit.unlockGoalsNeeded} goals)`
                    : `All 8 Spirits Unlocked (${hydrationMetrics.totalGoalsCompleted} goals)`}
                </span>
                <button
                  type="button"
                  onClick={() => setSanctuaryExpanded((s) => !s)}
                  className="shrink-0 font-bold text-[var(--st-accent)] underline underline-offset-2"
                >
                  {sanctuaryExpanded ? "Close" : `Spirits (${hydrationMetrics.unlockedSpiritIds.length}/8)`}
                </button>
              </div>

              <div
                className={`kx-accordion ${sanctuaryExpanded ? "is-open" : ""}`}
                aria-hidden={!sanctuaryExpanded}
              >
                <div className="kx-accordion-inner">
                  <div className="mt-2 grid grid-cols-4 gap-1.5 rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-2">
                    {WATER_SPIRIT_CATALOG.map((item) => {
                      const unlocked = hydrationMetrics.unlockedSpiritIds.includes(item.id);
                      const selected = spirit.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          tabIndex={sanctuaryExpanded ? 0 : -1}
                          onClick={() => onSelectWaterSpirit(item.id)}
                          title={
                            unlocked
                              ? `${item.name} (${item.treeName})`
                              : `Locked: complete ${item.unlockGoalsNeeded} daily water goals`
                          }
                          className={`relative flex flex-col items-center rounded-lg border p-1 transition-all ${
                            selected
                              ? "border-[var(--st-accent)] bg-white/15 ring-1 ring-[var(--st-accent)]"
                              : "border-transparent opacity-80 hover:opacity-100"
                          }`}
                        >
                          <WatercolorChibiSprite
                            spiritId={item.id}
                            vitality={unlocked ? "hydrated" : "dehydrated"}
                            evolutionStage={hydrationMetrics.evolutionStage}
                            size={34}
                            locked={!unlocked}
                          />
                          <span className="mt-0.5 max-w-full truncate text-[8.5px] font-semibold">
                            {unlocked ? item.name.split(" ")[0] : `${item.unlockGoalsNeeded}G`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 text-[10px] opacity-80">
                <span>
                  {hydrationMetrics.completedBottles} / {hydrationMetrics.goalBottles} bottles today
                </span>
                <div className="flex items-center gap-2">
                  {hydrationReminderDue && (
                    <button
                      type="button"
                      onClick={() => {
                        onSnoozeHydration();
                        setWaterMenuOpen(false);
                      }}
                      className="font-semibold underline hover:opacity-100"
                    >
                      Snooze 25m
                    </button>
                  )}
                  {hydrationMetrics.todayMl > 0 && (
                    <button
                      type="button"
                      onClick={onUndoWater}
                      className="font-semibold underline hover:opacity-100"
                    >
                      Undo sip
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setWaterMenuOpen(false);
                      onOpenHydrationSettings();
                    }}
                    className="font-semibold text-[var(--st-accent)] opacity-90 hover:opacity-100 hover:underline"
                  >
                    Style
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {addMenuOpen && (
          <div className="kx-origin-menu origin-bottom-left absolute bottom-12 left-0 z-50">
            <WidgetAddMenu
              widgets={widgets}
              onAddBlueprint={(tid) => {
                onAddBlueprint(tid);
                setAddMenuOpen(false);
              }}
              onClose={() => setAddMenuOpen(false)}
            />
          </div>
        )}
        {widgetsMenuOpen && (
          <div className="studio-panel-solid kx-origin-menu kx-mask-reveal origin-bottom-left absolute bottom-12 left-0 z-50 w-64 rounded-2xl p-2 shadow-2xl">
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] opacity-65">
                Canvas Widgets
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setWidgetsMenuOpen(false);
                    setAddMenuOpen(true);
                  }}
                  className="text-[10px] font-medium text-[var(--st-accent)] hover:underline"
                >
                  + Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWidgetsMenuOpen(false);
                    onOpenCustomizer();
                  }}
                  className="text-[10px] font-medium opacity-75 hover:opacity-100 hover:underline"
                >
                  Settings
                </button>
              </div>
            </div>
            <div className="mt-0.5 flex flex-col divide-y divide-white/[0.06]">
              {widgets.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  role="switch"
                  aria-checked={w.visible}
                  disabled={w.id === "timer"}
                  onClick={() => onToggleWidget(w.id)}
                  className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs hover:bg-white/[0.07] disabled:opacity-50"
                >
                  <span className="inline-flex items-center gap-2">
                    <WidgetRowIcon
                      widget={w}
                      muted={muted}
                      soundActiveCount={soundActiveCount}
                      batteryTelemetry={batteryTelemetry}
                    />
                    <span>{w.title}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`kx-toggle-switch relative inline-flex h-4 w-7 items-center rounded-full border transition-colors ${
                      w.visible
                        ? "border-transparent bg-[var(--st-accent)]"
                        : "border-white/20 bg-white/10"
                    }`}
                  >
                    <span
                      className={`inline-block h-2.5 w-2.5 rounded-full transition-transform ${
                        w.visible
                          ? "translate-x-[15px] bg-[var(--st-on-accent)]"
                          : "translate-x-[2px] bg-white/80"
                      }`}
                    />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="studio-pill-bar flex items-center gap-0.5 rounded-2xl px-1.5 py-1 text-white">
          <button
            type="button"
            onClick={() => onToggleWidget("tasks")}
            aria-pressed={tasksOpen}
            aria-label="Toggle Study Tasks"
            title="Tasks"
            className={`studio-icon-btn !min-h-8 !min-w-8 !rounded-xl ${
              tasksOpen ? "bg-white/15 opacity-100 text-[var(--st-accent)]" : ""
            }`}
          >
            <ListCheckIcon done={tasksOpen} className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onToggleWidget("sound")}
            aria-pressed={soundOpen}
            aria-label="Toggle Ambient Soundscapes"
            title={muted ? "Sound Muted" : soundActiveCount > 0 ? "Ambient Playing" : "Ambient Sounds"}
            className={`studio-icon-btn !min-h-8 !min-w-8 !rounded-xl ${
              soundOpen ? "bg-white/15 opacity-100" : ""
            }`}
          >
            <BlurIconSwap
              active={muted}
              activeIcon={<MuteIcon className="h-4 w-4 text-rose-400" />}
              inactiveIcon={
                soundActiveCount > 0 ? (
                  <VolumeIcon className="h-4 w-4 text-[var(--st-accent)]" />
                ) : (
                  <VolumeLowIcon className="h-4 w-4" />
                )
              }
            />
          </button>

          <button
            type="button"
            onClick={() => onToggleWidget("notes")}
            aria-pressed={notesOpen}
            aria-label="Toggle Notes Scratchpad"
            title="Scratchpad Notes"
            className={`studio-icon-btn hidden !min-h-8 !min-w-8 !rounded-xl sm:inline-flex ${
              notesOpen ? "bg-white/15 opacity-100 text-[var(--st-accent)]" : ""
            }`}
          >
            <PencilIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onToggleWidget("battery")}
            aria-pressed={batteryOpen}
            aria-label="Toggle Battery Status Widget"
            title={
              batteryTelemetry.supported
                ? `Battery ${batteryTelemetry.levelPct}%${
                    batteryTelemetry.activelyCharging
                      ? " (Charging)"
                      : batteryTelemetry.charging
                      ? " (Full)"
                      : " (On Battery)"
                  }`
                : batteryTelemetry.blockedBy === "brave"
                ? "Battery blocked by Brave"
                : "Battery Widget"
            }
            className={`studio-icon-btn hidden !min-h-8 !min-w-8 !rounded-xl sm:inline-flex ${
              batteryOpen ? "bg-white/15 opacity-100" : ""
            }`}
          >
            <BatteryStateIcon
              levelPct={batteryTelemetry.levelPct}
              charging={batteryTelemetry.activelyCharging}
              unavailable={!batteryTelemetry.supported}
              className={`h-4 w-4 ${
                batteryOpen && batteryTelemetry.activelyCharging
                  ? "text-emerald-300"
                  : !batteryTelemetry.supported
                  ? "opacity-65"
                  : batteryOpen
                  ? "text-[var(--st-accent)]"
                  : ""
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setWaterMenuOpen((o) => !o);
              setWidgetsMenuOpen(false);
              setAddMenuOpen(false);
            }}
            aria-expanded={waterMenuOpen}
            aria-label={`${hydrationMetrics.activeSpirit.name} hydration companion: ${formatWaterVolume(hydrationMetrics.todayMl, hydration.unit)} of ${formatWaterVolume(hydrationMetrics.goalMl, hydration.unit)}`}
            title={`${hydrationMetrics.activeSpirit.name}: ${formatWaterVolume(hydrationMetrics.todayMl, hydration.unit)} / ${formatWaterVolume(hydrationMetrics.goalMl, hydration.unit)} (${hydrationMetrics.progressPct}%)`}
            className={`studio-icon-btn relative !min-h-8 !min-w-8 !rounded-xl ${
              waterMenuOpen || bottleOpen ? "bg-white/15 opacity-100" : ""
            } ${hydrationReminderDue ? "ring-1 ring-[var(--st-accent)]" : ""}`}
          >
            <WatercolorChibiSprite
              spiritId={hydrationMetrics.activeSpirit.id}
              evolutionStage={hydrationMetrics.evolutionStage}
              progressPct={hydrationMetrics.rawPct}
              atmosphereEnabled={hydration.spiritAtmosphereEnabled !== false}
              scaleByStage={false}
              vitality={computeSpiritDisplayVitality(
                hydration,
                hydrationMetrics.progressPct,
                {
                  reminderDue: hydrationReminderDue,
                  isDecreasing: hydrationShift?.direction === "down",
                }
              )}
              size={24}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setAddMenuOpen((o) => !o);
              setWidgetsMenuOpen(false);
              setWaterMenuOpen(false);
            }}
            aria-expanded={addMenuOpen}
            aria-label="Add widget"
            title="Add Timer, Clock, or Widget"
            className={`studio-icon-btn !min-h-8 !min-w-8 !rounded-xl ${
              addMenuOpen ? "bg-white/15 opacity-100 text-[var(--st-accent)]" : ""
            }`}
          >
            <PlusIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setWidgetsMenuOpen((o) => !o);
              setAddMenuOpen(false);
            }}
            aria-expanded={widgetsMenuOpen}
            aria-label="Toggle more widgets"
            title="All Canvas Widgets"
            className={`studio-icon-btn !min-h-8 !min-w-8 !rounded-xl ${
              widgetsMenuOpen ? "bg-white/15 opacity-100 text-[var(--st-accent)]" : ""
            }`}
          >
            <LayoutGridIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom-Right Studio & Customization Cluster */}
      <div
        ref={storyContainerRef}
        className="pointer-events-auto relative flex items-center gap-1.5"
      >
        {storyMenuOpen && (
          <div className="studio-panel-solid kx-origin-menu kx-mask-reveal origin-bottom-right absolute right-0 bottom-12 z-50 w-80 rounded-2xl p-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] opacity-70">
                Companion Desk Notes
              </p>
              <button
                type="button"
                onClick={() => {
                  setStoryMenuOpen(false);
                  onOpenCustomizer();
                }}
                className="text-[10px] font-medium text-[var(--st-accent)] hover:underline"
              >
                Manage Pets
              </button>
            </div>

            {petStatuses.length > 0 && (
              <div className="space-y-2 border-t border-white/[0.08] pt-2">
                {petStatuses.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-2.5 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--st-ink)]">
                        {p.name}
                      </span>
                      <span className="text-[10px] opacity-65">
                        Stash: {p.biomeCount}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] opacity-85">{p.activity}</p>
                    <div className="mt-1.5 grid grid-cols-2 gap-2 text-[10px] opacity-70">
                      <div>
                        Hunger: {Math.round(p.needs.hunger)}%
                        <div className="mt-0.5 h-1 rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-[var(--st-secondary)]"
                            style={{ width: `${Math.min(100, Math.round(p.needs.hunger))}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        Energy: {Math.round(p.needs.energy)}%
                        <div className="mt-0.5 h-1 rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-[var(--st-accent)]"
                            style={{ width: `${Math.min(100, Math.round(p.needs.energy))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-white/[0.08] pt-2.5">
              <button
                type="button"
                onClick={() => onDropProp("bamboo")}
                className="studio-btn !min-h-7 !px-2.5 text-[10px]"
              >
                + Bamboo
              </button>
              <button
                type="button"
                onClick={() => onDropProp("carrot")}
                className="studio-btn !min-h-7 !px-2.5 text-[10px]"
              >
                + Carrot
              </button>
              <button
                type="button"
                onClick={() => onDropProp("bread")}
                className="studio-btn !min-h-7 !px-2.5 text-[10px]"
              >
                + Toast
              </button>
              <button
                type="button"
                onClick={() => onDropProp("treat")}
                className="studio-btn !min-h-7 !px-2.5 text-[10px]"
              >
                + Snack
              </button>
            </div>

            {petStories.length > 0 && (
              <div className="mt-2.5 max-h-28 space-y-1 overflow-y-auto border-t border-white/[0.08] pt-2 text-[11px] opacity-80">
                {petStories.slice(0, 6).map((s) => (
                  <p key={s.id} className="leading-snug">
                    <span className="font-mono text-[10px] opacity-55">
                      {s.timeStr}
                    </span>{" "}
                    {s.text}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="studio-pill-bar flex items-center gap-0.5 rounded-2xl px-1.5 py-1 text-white">
          <button
            type="button"
            onClick={onOpenScience}
            title="Study Science & Focus Heatmap"
            className="hidden h-8 items-center gap-1.5 rounded-xl px-2 text-xs font-medium opacity-90 hover:bg-white/12 hover:opacity-100 min-[420px]:inline-flex"
          >
            <CompanionScene
              companionId={companionId}
              state="focus"
              size={22}
              customUrl={customCompanionUrl}
            />
            <span className="studio-digit hidden text-[11px] whitespace-nowrap min-[860px]:inline">
              {todayHoursLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStoryMenuOpen((o) => !o)}
            aria-expanded={storyMenuOpen}
            disabled={activeCompanions.length === 0}
            title="Companion Feed & Snacks"
            className={`hidden h-8 items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-medium transition-colors disabled:opacity-40 sm:inline-flex ${
              storyMenuOpen
                ? "bg-[var(--st-accent)] text-[var(--st-on-accent)] font-semibold"
                : "opacity-85 hover:bg-white/12 hover:opacity-100"
            }`}
          >
            <PawIcon active={storyMenuOpen} className="h-3.5 w-3.5" />
            <span className="hidden whitespace-nowrap min-[860px]:inline">Pet Feed</span>
          </button>

          <button
            type="button"
            onClick={onTossToy}
            disabled={activeCompanions.length === 0}
            aria-label="Toss ball for companions"
            title="Toss Ball to Pets (T)"
            className="hidden h-8 items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-medium opacity-85 transition-colors hover:bg-white/12 hover:opacity-100 disabled:opacity-40 sm:inline-flex"
          >
            <BallIcon className="h-3.5 w-3.5" />
            <span className="hidden whitespace-nowrap min-[860px]:inline">Toss Ball</span>
          </button>

          <button
            type="button"
            onClick={onToggleFollowCursor}
            disabled={activeCompanions.length === 0}
            aria-pressed={followCursor}
            title={followCursor ? "Stop trailing mouse cursor" : "Companions follow mouse cursor"}
            className={`hidden h-8 items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-medium transition-colors lg:inline-flex ${
              followCursor
                ? "bg-[var(--st-accent)] text-[var(--st-on-accent)] font-semibold"
                : "opacity-85 hover:bg-white/12 hover:opacity-100"
            }`}
          >
            <CursorIcon active={followCursor} className="h-3.5 w-3.5" />
            <span>{followCursor ? "Following" : "Follow Mouse"}</span>
          </button>

          <button
            type="button"
            data-testid="dock-arrange-btn"
            data-magnetic="4"
            onClick={onToggleArrangeMode}
            aria-pressed={arrangeMode}
            aria-label={arrangeMode ? "Done arranging widgets" : "Arrange widgets"}
            title="Move & resize anything on canvas (E)"
            className={`kx-fitts-hit inline-flex h-8 items-center gap-1.5 rounded-xl px-2 text-[11px] font-medium transition-colors sm:px-2.5 ${
              arrangeMode
                ? "bg-[var(--st-accent)] text-[var(--st-on-accent)] font-semibold"
                : "opacity-85 hover:bg-white/12 hover:opacity-100"
            }`}
          >
            <ArrangeIcon active={arrangeMode} className="h-3.5 w-3.5 shrink-0" />
            <span className="max-[359px]:hidden">{arrangeMode ? "Done" : "Arrange"}</span>
          </button>

          <button
            type="button"
            data-magnetic="4"
            onClick={onOpenCustomizer}
            aria-label="Customize studio themes, wallpapers, fonts, and companions"
            title="Customize Studio"
            className="studio-icon-btn !min-h-8 !min-w-8 !rounded-xl"
          >
            <SlidersIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleFilmMode}
            aria-pressed={filmMode}
            aria-label="Borderless clean UI mode (H)"
            title="Clean Recording / Borderless Mode (H)"
            className="studio-icon-btn hidden !min-h-8 !min-w-8 !rounded-xl sm:inline-flex"
          >
            <EyeOffIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-pressed={isFullscreen}
            aria-label={isFullscreen ? "Exit Fullscreen (F)" : "Enter Borderless Fullscreen (F)"}
            title={isFullscreen ? "Exit Fullscreen (F)" : "Borderless Fullscreen (F · Shift+F hides UI too)"}
            className={`studio-icon-btn !min-h-8 !min-w-8 !rounded-xl ${
              isFullscreen ? "bg-white/20 opacity-100 text-[var(--st-accent)]" : ""
            }`}
          >
            <BlurIconSwap
              active={isFullscreen}
              activeIcon={<FullscreenExitIcon className="h-4 w-4" />}
              inactiveIcon={<FullscreenEnterIcon className="h-4 w-4" />}
            />
          </button>

          <button
            type="button"
            data-magnetic="4"
            onClick={onOpenAccount}
            aria-label={user ? "Account sync and focus leaderboard" : "Sign in to sync workspace and view leaderboard"}
            title={user ? `${user.displayName} · Account Sync & Leaderboard` : "Sign in & Focus Leaderboard"}
            className="kx-fitts-hit inline-flex h-8 items-center gap-1.5 rounded-xl px-2 text-[11px] font-medium opacity-90 transition-colors hover:bg-white/12 hover:opacity-100"
          >
            <TrophyIcon className="h-3.5 w-3.5 text-[var(--st-accent)]" />
            <span className="hidden max-w-24 truncate min-[860px]:inline">
              {user ? user.displayName.split(" ")[0] : "Board"}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenFoodSupport}
            aria-label="Buy me some food via GPay UPI"
            title="Buy me some food (GPay UPI)"
            className="studio-icon-btn hidden !min-h-8 !min-w-8 !rounded-xl md:inline-flex"
          >
            <CoffeeBowlIcon className="h-4 w-4 text-[var(--st-secondary)]" />
          </button>

          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="Keyboard shortcuts"
            title="Shortcuts (?)"
            className="studio-icon-btn hidden !min-h-8 !min-w-8 !rounded-xl sm:inline-flex"
          >
            <KeyboardIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
    </>
  );
}
