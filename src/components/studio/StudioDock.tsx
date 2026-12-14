"use client";

import { useEffect, useRef, useState } from "react";
import { CompanionScene } from "@/components/studio/companions/CompanionScene";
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
} from "@/components/studio/StudyIcons";
import type { LiveBatterySnapshot } from "@/components/studio/widgets/BatteryWidget";
import type { LoungeUser } from "@/lib/lounge";
import type {
  PetStatusSummary,
  SimStoryEntry,
  WorldPropId,
} from "@/lib/studio/companionSimEngine";
import type { CompanionId, WidgetLayoutItem } from "@/types/studio";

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
  onOpenScience: () => void;
  onOpenShortcuts: () => void;
  onOpenAccount: () => void;
  onOpenFoodSupport: () => void;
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
  onOpenScience,
  onOpenShortcuts,
  onOpenAccount,
  onOpenFoodSupport,
}: StudioDockProps) {
  const [widgetsMenuOpen, setWidgetsMenuOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [storyMenuOpen, setStoryMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const storyContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!widgetsMenuOpen && !storyMenuOpen && !addMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        (widgetsMenuOpen || addMenuOpen) &&
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setWidgetsMenuOpen(false);
        setAddMenuOpen(false);
      }
      if (
        storyMenuOpen &&
        storyContainerRef.current &&
        !storyContainerRef.current.contains(e.target as Node)
      ) {
        setStoryMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setWidgetsMenuOpen(false);
        setAddMenuOpen(false);
        setStoryMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [widgetsMenuOpen, storyMenuOpen, addMenuOpen]);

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
            {isFullscreen ? (
              <FullscreenExitIcon className="h-3.5 w-3.5 text-[var(--st-accent)]" />
            ) : (
              <FullscreenEnterIcon className="h-3.5 w-3.5" />
            )}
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

  return (
    <div className="pointer-events-none absolute inset-x-2 bottom-2.5 z-50 flex items-center justify-between gap-1.5 sm:inset-x-4 sm:bottom-4">
      {/* Bottom-Left Quiet Utility Cluster */}
      <div
        ref={menuContainerRef}
        className="pointer-events-auto relative flex items-center"
      >
        {addMenuOpen && (
          <div className="absolute bottom-12 left-0 z-50">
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
          <div className="studio-panel-solid absolute bottom-12 left-0 z-50 w-64 rounded-2xl p-2 shadow-2xl">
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
                    className={`relative inline-flex h-4 w-7 items-center rounded-full border transition-colors ${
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
            {muted ? (
              <MuteIcon className="h-4 w-4 text-rose-400" />
            ) : soundActiveCount > 0 ? (
              <VolumeIcon className="h-4 w-4 text-[var(--st-accent)]" />
            ) : (
              <VolumeLowIcon className="h-4 w-4" />
            )}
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
              setAddMenuOpen((o) => !o);
              setWidgetsMenuOpen(false);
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
          <div className="studio-panel-solid absolute right-0 bottom-12 z-50 w-80 rounded-2xl p-3 text-xs shadow-2xl">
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
                    className="rounded-xl border border-white/[0.08] bg-black/25 px-2.5 py-2"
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
            onClick={onToggleArrangeMode}
            aria-pressed={arrangeMode}
            aria-label={arrangeMode ? "Done arranging widgets" : "Arrange widgets"}
            title="Move & resize anything on canvas (E)"
            className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-2 text-[11px] font-medium transition-colors sm:px-2.5 ${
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
            {isFullscreen ? (
              <FullscreenExitIcon className="h-4 w-4" />
            ) : (
              <FullscreenEnterIcon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={user ? "Account sync and focus leaderboard" : "Sign in to sync workspace and view leaderboard"}
            title={user ? `${user.displayName} · Account Sync & Leaderboard` : "Sign in & Focus Leaderboard"}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl px-2 text-[11px] font-medium opacity-90 transition-colors hover:bg-white/12 hover:opacity-100"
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
  );
}
