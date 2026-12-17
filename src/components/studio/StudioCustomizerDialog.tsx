"use client";

import { useMemo, useRef, useState } from "react";
import {
  CompanionScene,
  studioAsset,
} from "@/components/studio/companions/CompanionScene";
import { HoldToConfirmButton } from "@/components/ui/HoldToConfirmButton";
import { SlidingTabGroup } from "@/components/ui/SlidingTabGroup";
import { NumericDraftInput } from "@/components/studio/NumericDraftInput";
import { StudioDialog } from "@/components/studio/StudioDialog";
import { CompanionEmptyState } from "@/components/studio/StudioStates";
import { WidgetAddMenu } from "@/components/studio/WidgetAddMenu";
import { WidgetAppearanceEditor } from "@/components/studio/WidgetAppearanceEditor";
import { canDeleteWidgetInstance } from "@/lib/studio/widgetRegistry";
import {
  BOTTLE_VESSEL_PRESETS_ML,
  computeHydrationMetrics,
  DEFAULT_HYDRATION_STATE,
  HYDRATION_LIQUID_THEMES,
  HYDRATION_VESSEL_STYLES,
  type HydrationMetrics,
  WATER_SPIRIT_CATALOG,
} from "@/lib/studio/hydration";
import { getLocalDateKey } from "@/lib/studio/studyScience";
import { WatercolorChibiSprite } from "@/components/studio/WatercolorChibiArt";
import {
  ChevronDownIcon,
  ClockIcon,
  CopyIcon,
  ImageIcon,
  LayoutGridIcon,
  PaletteIcon,
  PawIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UploadIcon,
} from "@/components/studio/StudyIcons";
import { formatBytes } from "@/lib/studio/mediaDb";
import {
  BUILTIN_SCENES,
  COMPANION_ROSTER,
  FONT_CHOICES,
  QUICK_SCENE_PRESETS,
  SCENE_CATEGORIES,
  STUDIO_THEMES,
  type SceneCategoryId,
} from "@/lib/studio/presets";
import type { WorldPropId } from "@/lib/studio/companionSimEngine";
import type {
  BackgroundSettings,
  BatterySettings,
  BatteryVisualStyle,
  CanvasSceneId,
  CompanionId,
  CustomFontMeta,
  FontChoiceId,
  HydrationState,
  MediaAssetMeta,
  StudioPersistedState,
  StudioThemeId,
  TimerSettings,
  WaterSpiritId,
  WidgetAppearance,
  WidgetLayoutItem,
} from "@/types/studio";

interface StudioCustomizerDialogProps {
  open: boolean;
  onClose: () => void;
  state: StudioPersistedState;
  mediaAssets: MediaAssetMeta[];
  customFont: CustomFontMeta | null;
  activeCompanionUrl: string | null;
  mediaBusy: boolean;
  onUpdateWidget: (id: string, patch: Partial<WidgetLayoutItem>) => void;
  onUpdateWidgetAppearance: (id: string, patch: Partial<WidgetAppearance> | null) => void;
  onApplyAppearanceToAll: (appearance: WidgetAppearance) => void;
  onAddBlueprint: (templateId: string) => void;
  onDuplicateWidget: (id: string) => void;
  onDeleteWidget: (id: string) => void;
  onRenameWidget: (id: string, title: string) => void;
  onUpdateTimerCountsTowardStudy: (timerId: string, enabled: boolean) => void;
  onToggleSnap: () => void;
  onResetLayout: () => void;
  onApplyScenePreset: (presetId: string) => void;
  onExportJson: () => string;
  onImportJson: (raw: string) => boolean;
  onSetTheme: (id: StudioThemeId) => void;
  onSetFont: (id: FontChoiceId) => void;
  onSetCompanion: (id: CompanionId) => void;
  onToggleActiveCompanion: (id: CompanionId) => void;
  onToggleFollowCursor: () => void;
  onToggleBiomes: () => void;
  onToggleWidgetNudging: () => void;
  onSetDialogueOpacity: (opacity: number) => void;
  onDropProp: (prop: WorldPropId) => void;
  onTossToy: () => void;
  onUpdateBackground: (patch: Partial<BackgroundSettings>) => void;
  onUpdateBatterySettings: (patch: Partial<BatterySettings>) => void;
  onUpdateTimerSettings: (patch: Partial<TimerSettings>, reset?: boolean) => void;
  onUpdateHydrationSettings: (patch: Partial<HydrationState>) => void;
  hydrationMetrics?: HydrationMetrics;
  onSelectWaterSpirit?: (id: WaterSpiritId) => void;
  onUpdateSciencePrompt: (enabled: boolean) => void;
  onUploadBg: (file: File) => void;
  onUploadCompanion: (file: File) => void;
  onUploadFont: (file: File) => void;
  onRemoveCustomFont: () => void;
  onRemoveAsset: (id: string) => void;
}

type SectionId = "canvas" | "scenes" | "appearance" | "companions" | "timer";

type SceneFolderId = SceneCategoryId | "all";

const SCENE_THUMBNAILS: Record<CanvasSceneId, string> = {
  "sunset-selfie-cat": "/scenes/meow/sunset-selfie-cat.jpg",
  "sleepy-doorcam-cat": "/scenes/meow/sleepy-doorcam-cat.jpg",
  "peeping-kitten": "/scenes/meow/peeping-kitten.jpg",
  "four-cats-gang": "/scenes/meow/four-cats-gang-poster.jpg",
  "snowy-leopard-paw": "/scenes/meow/snowy-leopard-paw.jpg",
  "dancing-night-cat": "/scenes/meow/dancing-night-cat-poster.jpg",
  "sakura-leopard-paw": "/scenes/meow/sakura-leopard-paw.jpg",
  "nightvision-beer-cat": "/scenes/meow/nightvision-beer-cat.jpg",
  "kyoto-cafe": "/scenes/kyoto-cafe.jpg",
  "kyoto-dusk-river": "/scenes/kyoto-dusk-river.jpg",
  "reading-room": "/scenes/reading-room.jpg",
  "forest-mist": "/scenes/forest-mist.jpg",
  "ryoanji-garden": "/scenes/ryoanji-garden.jpg",
  "pixel-library": "/scenes/pixel-library-bg.png",
  "pixel-winter": "/scenes/pixel-winter-bg.png",
};

const SCENE_THUMBNAIL_POSITIONS: Partial<Record<CanvasSceneId, string>> = {
  "sunset-selfie-cat": "35% center",
  "sleepy-doorcam-cat": "75% bottom",
  "peeping-kitten": "78% center",
  "four-cats-gang": "center bottom",
  "snowy-leopard-paw": "65% center",
  "sakura-leopard-paw": "72% center",
  "nightvision-beer-cat": "42% bottom",
};

const NAV_ITEMS: Array<{
  id: SectionId;
  group: string;
  label: string;
  title: string;
  subtitle: string;
  keywords: string;
}> = [
  {
    id: "canvas",
    group: "Workspace",
    label: "Canvas & Presets",
    title: "Canvas & Presets",
    subtitle: "Switch studio layouts cleanly, customize battery readout, or back up JSON.",
    keywords: "preset layout widgets clock timer duplicate battery charging speed percentage power smart snap guides alignment export import json",
  },
  {
    id: "scenes",
    group: "Workspace",
    label: "Scenes & Media",
    title: "Scenes & Media Vault",
    subtitle: "Pick open-licensed backgrounds or store local GIFs and videos in your browser.",
    keywords: "background wallpaper video gif youtube url chroma green blur dim warmth",
  },
  {
    id: "appearance",
    group: "Look & Feel",
    label: "Themes & Fonts",
    title: "Themes & Typography",
    subtitle: "Fine-tune palette contrast, Maiky Retro Demo, or load local font files.",
    keywords: "theme color palette dark light font typography amoretti maiky outfit mono serif",
  },
  {
    id: "companions",
    group: "Look & Feel",
    label: "Companions",
    title: "Ring Buddy & Floor Crew",
    subtitle: "Choose who rides your focus arc and which pets keep you company below.",
    keywords: "companion pet cat neko dog akita fox panda totoro spirit raccoon shimeji miku ball cursor emoji",
  },
  {
    id: "timer",
    group: "Focus Engine",
    label: "Timer Rules",
    title: "Timer & Study Science",
    subtitle: "Customize Pomodoro rounds, Flowtime break scaling, and recall prompts.",
    keywords: "pomodoro duration minutes short long break flowtime auto start recall nudge marathon hydration water bottle",
  },
];

function SettingSwitchRow({
  label,
  hint,
  checked,
  disabled = false,
  onToggle,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onToggle}
      className="flex w-full items-center justify-between gap-4 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-[var(--st-ink)]">{label}</p>
        {hint && (
          <p className="mt-0.5 text-[11px] leading-snug text-[var(--st-ink-muted)]">
            {hint}
          </p>
        )}
      </div>
      <span
        aria-hidden="true"
        className={`kx-toggle-switch relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 ${
          checked
            ? "border-transparent bg-[var(--st-accent)]"
            : "border-white/20 bg-white/10"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full shadow-sm transition-transform duration-150 ${
            checked
              ? "translate-x-[18px] bg-[var(--st-on-accent)]"
              : "translate-x-[3px] bg-white/85"
          }`}
        />
      </span>
    </button>
  );
}

function SectionNavIcon({ id, className }: { id: SectionId; className?: string }) {
  if (id === "canvas") return <LayoutGridIcon className={className} />;
  if (id === "scenes") return <ImageIcon className={className} />;
  if (id === "appearance") return <PaletteIcon className={className} />;
  if (id === "companions") return <PawIcon className={className} />;
  return <ClockIcon className={className} />;
}

export function StudioCustomizerDialog({
  open,
  onClose,
  state,
  mediaAssets,
  customFont,
  activeCompanionUrl,
  mediaBusy,
  onUpdateWidget,
  onUpdateWidgetAppearance,
  onApplyAppearanceToAll,
  onAddBlueprint,
  onDuplicateWidget,
  onDeleteWidget,
  onRenameWidget,
  onUpdateTimerCountsTowardStudy,
  onToggleSnap,
  onResetLayout,
  onApplyScenePreset,
  onExportJson,
  onImportJson,
  onSetTheme,
  onSetFont,
  onSetCompanion,
  onToggleActiveCompanion,
  onToggleFollowCursor,
  onToggleBiomes,
  onToggleWidgetNudging,
  onSetDialogueOpacity,
  onDropProp,
  onTossToy,
  onUpdateBackground,
  onUpdateBatterySettings,
  onUpdateTimerSettings,
  onUpdateHydrationSettings,
  hydrationMetrics,
  onSelectWaterSpirit,
  onUpdateSciencePrompt,
  onUploadBg,
  onUploadCompanion,
  onUploadFont,
  onRemoveCustomFont,
  onRemoveAsset,
}: StudioCustomizerDialogProps) {
  const [section, setSection] = useState<SectionId>("canvas");
  const [sceneFolder, setSceneFolder] = useState<SceneFolderId>("scenery");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAdvancedJson, setShowAdvancedJson] = useState(false);
  const [addWidgetMenuOpen, setAddWidgetMenuOpen] = useState(false);
  const [editingWidgetStyleId, setEditingWidgetStyleId] = useState<string | null>(null);
  const [showExternalBg, setShowExternalBg] = useState(false);
  const [importDraft, setImportDraft] = useState("");
  const [importMessage, setImportMessage] = useState("");

  const bgUploadRef = useRef<HTMLInputElement | null>(null);
  const compUploadRef = useRef<HTMLInputElement | null>(null);
  const fontUploadRef = useRef<HTMLInputElement | null>(null);

  const bgAssets = mediaAssets.filter((a) => a.kind === "background");
  const compAssets = mediaAssets.filter((a) => a.kind === "companion");

  const activeMeta = useMemo(
    () => NAV_ITEMS.find((item) => item.id === section) ?? NAV_ITEMS[0]!,
    [section]
  );

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    );
  }, [searchQuery]);

  const activeRingComp =
    COMPANION_ROSTER.find((c) => c.id === state.companionId) ??
    COMPANION_ROSTER[0]!;

  return (
    <StudioDialog
      open={open}
      onClose={onClose}
      title="Studio Settings"
      subtitle="All uploaded media, custom fonts, and layouts stay strictly in your local browser."
      noBodyPadding
    >
      <div className="flex flex-col md:h-[min(70vh,580px)] md:flex-row">
        {/* Left Master Navigation Sidebar */}
        <aside className="flex shrink-0 flex-col gap-3 border-b border-[var(--st-border)] bg-[var(--st-card-well)] p-3.5 md:w-60 md:border-r md:border-b-0">
          <div className="kx-search-expand relative focus-within:ring-1 focus-within:ring-[var(--st-accent)] rounded-xl">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 opacity-55" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && searchQuery) {
                  e.stopPropagation();
                  setSearchQuery("");
                }
              }}
              placeholder="Find a setting..."
              aria-label="Filter settings"
              className="w-full rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] py-1.5 pr-3 pl-8 text-xs placeholder:text-[var(--st-ink-muted)]"
            />
          </div>

          <nav
            role="tablist"
            aria-label="Studio settings categories"
            className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:gap-0.5 md:overflow-visible md:pb-0"
          >
            {(["Workspace", "Look & Feel", "Focus Engine"] as const).map(
              (groupName) => (
                <div
                  key={groupName}
                  className="flex gap-1 md:mb-2.5 md:flex-col md:gap-0.5"
                >
                  <span className="hidden px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] opacity-45 md:block">
                    {groupName}
                  </span>
                  {NAV_ITEMS.filter((i) => i.group === groupName).map((item) => {
                    const isActive = section === item.id && !searchQuery.trim();
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={section === item.id}
                        onClick={() => {
                          setSection(item.id);
                          setSearchQuery("");
                        }}
                        className={`relative flex shrink-0 items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                          isActive
                            ? "bg-[var(--st-accent)]/16 font-semibold text-[var(--st-ink)]"
                            : "font-medium text-[var(--st-ink-muted)] hover:bg-[var(--st-ink)]/[0.06] hover:text-[var(--st-ink)]"
                        }`}
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="hidden h-4 w-0.5 rounded-full bg-[var(--st-accent)] md:block"
                          />
                        )}
                        <SectionNavIcon id={item.id} className="h-4 w-4 shrink-0 opacity-85" />
                        <span className="whitespace-nowrap">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )
            )}
          </nav>

          <div className="mt-auto hidden rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-2.5 text-[11px] text-[var(--st-ink-muted)] md:block">
            <p className="font-medium text-[var(--st-ink)]">Quick Shortcuts</p>
            <p className="mt-0.5 leading-relaxed">
              Press <kbd className="font-mono text-[var(--st-accent)]">E</kbd> to
              drag/resize anything, or{" "}
              <kbd className="font-mono text-[var(--st-accent)]">H</kbd> for clean
              Film Mode.
            </p>
          </div>
        </aside>

        {/* Right Detail Content Pane */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="border-b border-[var(--st-border)] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-[var(--st-ink)]">
              {searchQuery.trim()
                ? `Search results for "${searchQuery.trim()}"`
                : activeMeta.title}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--st-ink-muted)]">
              {searchQuery.trim()
                ? "Select a matching settings category to jump straight in."
                : activeMeta.subtitle}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-5 text-xs">
            {/* Search Results View */}
            {searchQuery.trim() ? (
              searchMatches.length === 0 ? (
                <div className="rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-6 text-center">
                  <p className="text-sm font-medium">No matching settings found</p>
                  <p className="mt-1 text-xs text-[var(--st-ink-muted)]">
                    Try searching for Pomodoro, YouTube, Maiky, Duck, or Widgets.
                  </p>
                </div>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {searchMatches.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSection(item.id);
                        setSearchQuery("");
                      }}
                      className="flex items-start gap-3 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3.5 text-left transition-colors hover:border-[var(--st-accent)] hover:bg-white/[0.04]"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-[var(--st-accent)]">
                        <SectionNavIcon id={item.id} className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-[var(--st-ink)]">
                          {item.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--st-ink-muted)]">
                          {item.subtitle}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )
            ) : (
              <>
                {/* SECTION 1: CANVAS & PRESETS */}
                {section === "canvas" && (
                  <div className="space-y-6">
                    <section className="space-y-2.5">
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--st-ink-muted)]">
                        1-Click Studio Setups
                      </h4>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {QUICK_SCENE_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => onApplyScenePreset(preset.id)}
                            className="rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3 text-left transition-colors hover:border-[var(--st-accent)] hover:bg-white/[0.04]"
                          >
                            <p className="font-semibold text-[var(--st-ink)]">
                              {preset.label}
                            </p>
                            <p className="mt-1 text-[11px] leading-relaxed text-[var(--st-ink-muted)]">
                              {preset.description}
                            </p>
                          </button>
                        ))}
                      </div>
                    </section>

                    <section className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--st-ink-muted)]">
                          Active Canvas Widgets
                        </h4>
                        <div className="relative flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setAddWidgetMenuOpen((o) => !o)}
                            aria-expanded={addWidgetMenuOpen}
                            className="studio-btn studio-btn-primary !min-h-7 !px-3 text-[11px]"
                          >
                            <PlusIcon className="h-3 w-3" />
                            <span>Add Widget</span>
                          </button>
                          <HoldToConfirmButton
                            idleLabel="Hold to Reset"
                            holdingLabel="Resetting..."
                            confirmedLabel="Reset ✓"
                            holdMs={750}
                            onConfirm={onResetLayout}
                            className="studio-btn !min-h-7 !px-3 text-[11px]"
                            title="Press and hold to reset widget positions to default"
                          />
                          {addWidgetMenuOpen && (
                            <div className="absolute right-0 top-9 z-40">
                              <WidgetAddMenu
                                widgets={state.widgets}
                                onAddBlueprint={(tid) => {
                                  onAddBlueprint(tid);
                                  setAddWidgetMenuOpen(false);
                                }}
                                onClose={() => setAddWidgetMenuOpen(false)}
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="divide-y divide-[var(--st-border)] rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-1.5">
                        {state.widgets.map((w) => {
                          const styleOpen = editingWidgetStyleId === w.id;
                          const timerInst =
                            w.kind === "timer" ? state.timers[w.id] : undefined;
                          const deletable = canDeleteWidgetInstance(w, state.widgets);
                          return (
                            <div key={w.id} className="rounded-xl">
                              <div className="flex flex-wrap items-center gap-1.5 pr-2">
                                <div className="min-w-[160px] flex-1">
                                  <SettingSwitchRow
                                    label={w.title}
                                    hint={
                                      w.id === "timer"
                                        ? "Primary timer stage widget"
                                        : w.kind === "timer"
                                        ? timerInst?.countsTowardStudy
                                          ? "Counts toward study stats"
                                          : "Personal timer (excluded from stats)"
                                        : undefined
                                    }
                                    checked={w.visible}
                                    disabled={w.id === "timer"}
                                    onToggle={() =>
                                      onUpdateWidget(w.id, { visible: !w.visible })
                                    }
                                  />
                                </div>
                                <div className="flex flex-wrap items-center gap-1 py-1">
                                  {w.kind === "timer" && timerInst && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateTimerCountsTowardStudy(
                                          w.id,
                                          !timerInst.countsTowardStudy
                                        )
                                      }
                                      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-1 text-[10px] font-medium transition-colors ${
                                        timerInst.countsTowardStudy
                                          ? "border-[var(--st-accent)]/60 bg-[var(--st-accent)]/15 text-[var(--st-ink)]"
                                          : "border-[var(--st-border)] opacity-70 hover:opacity-100"
                                      }`}
                                      title="Toggle whether this timer logs study sessions"
                                    >
                                      {timerInst.countsTowardStudy
                                        ? "Study Log: On"
                                        : "Personal"}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = window.prompt(
                                        "Rename widget:",
                                        w.title
                                      );
                                      if (next !== null) onRenameWidget(w.id, next);
                                    }}
                                    className="inline-flex shrink-0 items-center rounded-full border border-[var(--st-border)] px-2 py-1 text-[10px] font-medium opacity-75 hover:opacity-100"
                                  >
                                    Rename
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDuplicateWidget(w.id)}
                                    aria-label={`Duplicate ${w.title}`}
                                    title="Duplicate widget"
                                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--st-border)] px-2 py-1 text-[10px] font-medium opacity-75 hover:opacity-100"
                                  >
                                    <CopyIcon className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-expanded={styleOpen}
                                    aria-label={`Customize surface of ${w.title}`}
                                    onClick={() =>
                                      setEditingWidgetStyleId(styleOpen ? null : w.id)
                                    }
                                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-medium transition-colors ${
                                      styleOpen
                                        ? "border-[var(--st-accent)] bg-[var(--st-accent)] text-[var(--st-on-accent)] font-semibold"
                                        : "border-[var(--st-border)] opacity-75 hover:opacity-100"
                                    }`}
                                  >
                                    <PaletteIcon className="h-3 w-3" />
                                    <span>Surface</span>
                                  </button>
                                  {deletable && (
                                    <button
                                      type="button"
                                      onClick={() => onDeleteWidget(w.id)}
                                      aria-label={`Delete ${w.title}`}
                                      title="Delete widget"
                                      className="inline-flex shrink-0 items-center rounded-full border border-[var(--st-border)] px-2 py-1 text-[10px] text-rose-300 opacity-80 hover:border-rose-400/50 hover:opacity-100"
                                    >
                                      <TrashIcon className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              {styleOpen && (
                                <div className="mx-3 mb-2.5 rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3">
                                  <WidgetAppearanceEditor
                                    widget={w}
                                    onChange={(nextPatch) =>
                                      onUpdateWidgetAppearance(w.id, nextPatch)
                                    }
                                    onReset={() =>
                                      onUpdateWidgetAppearance(w.id, null)
                                    }
                                    onApplyToAll={onApplyAppearanceToAll}
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    <section className="divide-y divide-[var(--st-border)] rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-1.5">
                      <SettingSwitchRow
                        label="Smart alignment snapping"
                        hint="Canva-style guides snap widgets to canvas centers, margins, thirds, and sibling edges (hold Alt on desktop to bypass)"
                        checked={state.snapToGrid}
                        onToggle={onToggleSnap}
                      />
                    </section>

                    <section className="studio-paper-card space-y-3 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--st-ink-muted)]">
                            Battery Telemetry Widget
                          </h4>
                          <p className="mt-0.5 text-[11px] text-[var(--st-ink-muted)]">
                            Reads real browser charge level, ETA to full or empty, and rate when supported.
                          </p>
                        </div>
                        <div className="flex gap-1">
                          {(["minimal", "pill", "bar"] as BatteryVisualStyle[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => onUpdateBatterySettings({ style: st })}
                              className={`rounded-full px-2.5 py-1 text-[11px] capitalize transition-colors ${
                                state.batterySettings.style === st
                                  ? "bg-[var(--st-accent)] font-semibold text-[var(--st-on-accent)]"
                                  : "border border-[var(--st-border)] opacity-80 hover:opacity-100"
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="divide-y divide-[var(--st-border)] rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-1">
                        <SettingSwitchRow
                          label="Show battery percentage"
                          hint="Displays remaining percentage beside the battery meter icon"
                          checked={state.batterySettings.showPercentage}
                          onToggle={() =>
                            onUpdateBatterySettings({
                              showPercentage: !state.batterySettings.showPercentage,
                            })
                          }
                        />
                        <SettingSwitchRow
                          label="Show charging status & mark"
                          hint="Shows Charging, Plugged Full, or On battery with the charging bolt indicator"
                          checked={state.batterySettings.showChargingState}
                          onToggle={() =>
                            onUpdateBatterySettings({
                              showChargingState: !state.batterySettings.showChargingState,
                            })
                          }
                        />
                        <SettingSwitchRow
                          label="Show time to charge or discharge"
                          hint="Estimates hours and minutes left until full or empty when plugged in or unplugged"
                          checked={state.batterySettings.showTimeRemaining}
                          onToggle={() =>
                            onUpdateBatterySettings({
                              showTimeRemaining: !state.batterySettings.showTimeRemaining,
                            })
                          }
                        />
                        <SettingSwitchRow
                          label="Show charge & drain speed (%/hr)"
                          hint="Tracks charge velocity (+%/h) or drain velocity (-%/h) over time"
                          checked={state.batterySettings.showChargeRate}
                          onToggle={() =>
                            onUpdateBatterySettings({
                              showChargeRate: !state.batterySettings.showChargeRate,
                            })
                          }
                        />
                      </div>

                      <label className="flex items-center justify-between gap-3 pt-1">
                        <span className="font-medium">Low battery highlight threshold (%)</span>
                        <NumericDraftInput
                          min={5}
                          max={50}
                          value={state.batterySettings.lowThresholdPct}
                          onCommit={(val) =>
                            onUpdateBatterySettings({ lowThresholdPct: val })
                          }
                          className="studio-digit w-20 rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-2.5 py-1 text-center font-semibold"
                        />
                      </label>
                      <p className="text-[11px] leading-relaxed text-[var(--st-ink-muted)]">
                        Privacy note: Brave, Safari, and Firefox block or lock the browser Battery API (Brave hardcodes 100% + charging). Open in Chrome or Edge for live percentage, charger unplug detection, ETA, and charge speed.
                      </p>
                    </section>

                    {/* Progressive Disclosure: Advanced Backup & Portability */}
                    <section className="rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)]">
                      <button
                        type="button"
                        aria-expanded={showAdvancedJson}
                        onClick={() => setShowAdvancedJson((o) => !o)}
                        className="flex w-full items-center justify-between px-4 py-3 text-left font-medium hover:bg-white/[0.04]"
                      >
                        <span>Advanced: Export or Import Scene JSON</span>
                        <ChevronDownIcon
                          className={`h-4 w-4 transition-transform ${
                            showAdvancedJson ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {showAdvancedJson && (
                        <div className="space-y-2.5 border-t border-[var(--st-border)] p-4">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const json = onExportJson();
                                setImportDraft(json);
                                void navigator.clipboard?.writeText(json);
                                setImportMessage("Scene JSON copied to clipboard.");
                              }}
                              className="studio-btn !min-h-8 text-xs"
                            >
                              Copy Current Scene JSON
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const ok = onImportJson(importDraft);
                                setImportMessage(
                                  ok ? "Imported scene cleanly." : "Invalid scene JSON."
                                );
                              }}
                              className="studio-btn !min-h-8 text-xs"
                            >
                              Apply Pasted JSON
                            </button>
                          </div>
                          <textarea
                            aria-label="Scene preset JSON"
                            rows={3}
                            value={importDraft}
                            onChange={(e) => setImportDraft(e.target.value)}
                            placeholder="Paste exported studio scene JSON here..."
                            className="w-full rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-2.5 font-mono text-[11px]"
                          />
                          {importMessage && (
                            <p className="text-[11px] text-[var(--st-secondary)]">
                              {importMessage}
                            </p>
                          )}
                        </div>
                      )}
                    </section>
                  </div>
                )}

                {/* SECTION 2: SCENES & MEDIA VAULT */}
                {section === "scenes" && (
                  <div className="space-y-6">
                    {(() => {
                      const scenesByCategory = (catId: SceneCategoryId) =>
                        BUILTIN_SCENES.filter((s) => s.category === catId);
                      const folderTabs: Array<{
                        id: SceneFolderId;
                        label: string;
                        count: number;
                      }> = [
                        ...SCENE_CATEGORIES.map((cat) => ({
                          id: cat.id,
                          label: cat.label,
                          count: scenesByCategory(cat.id).length,
                        })),
                        { id: "all", label: "All", count: BUILTIN_SCENES.length },
                      ];
                      const activeCatIdx = SCENE_CATEGORIES.findIndex((c) => c.id === sceneFolder);
                      const nextCategory =
                        sceneFolder !== "all" && activeCatIdx >= 0 && SCENE_CATEGORIES.length > 1
                          ? SCENE_CATEGORIES[(activeCatIdx + 1) % SCENE_CATEGORIES.length]!
                          : null;
                      const visibleGroups =
                        sceneFolder === "all"
                          ? SCENE_CATEGORIES.map((cat) => ({
                              id: cat.id,
                              title: cat.label,
                              scenes: scenesByCategory(cat.id),
                            }))
                          : SCENE_CATEGORIES.filter((cat) => cat.id === sceneFolder).map((cat) => ({
                              id: cat.id,
                              title: `${cat.label} Folder`,
                              scenes: scenesByCategory(cat.id),
                            }));

                      return (
                        <section className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--st-ink-muted)]">
                          Wallpaper Folders
                        </h4>
                        <SlidingTabGroup<SceneFolderId>
                          ariaLabel="Wallpaper folders"
                          activeId={sceneFolder}
                          onChange={setSceneFolder}
                          className="max-w-full overflow-x-auto"
                          buttonClassName="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium"
                          items={folderTabs.map((tab) => ({
                            id: tab.id,
                            dataAttr: { "data-scene-folder": tab.id },
                            label: (
                              <>
                                {tab.id === "meow" && <PawIcon className="h-3 w-3" />}
                                {tab.id === "scenery" && <ImageIcon className="h-3 w-3" />}
                                <span>{tab.label}</span>
                              </>
                            ),
                            badge: (
                              <span className="rounded-full bg-black/15 px-1.5 py-0 text-[10px] opacity-80">
                                {tab.count}
                              </span>
                            ),
                          }))}
                        />
                      </div>

                      <div className="space-y-4">
                        {visibleGroups.map((group) => (
                          <div key={group.id} className="space-y-2">
                            {sceneFolder === "all" && (
                              <p className="text-[11px] font-semibold tracking-wide text-[var(--st-ink-muted)]">
                                {group.title} ({group.scenes.length})
                              </p>
                            )}
                            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                              {group.scenes.map((scene) => {
                                const selected =
                                  state.background.kind === "scene" &&
                                  state.background.sceneId === scene.id;
                                return (
                                  <button
                                    key={scene.id}
                                    type="button"
                                    data-scene-card={scene.id}
                                    onClick={() =>
                                      onUpdateBackground({
                                        kind: "scene",
                                        sceneId: scene.id,
                                      })
                                    }
                                    className={`group overflow-hidden rounded-2xl border text-left transition-all ${
                                      selected
                                        ? "border-[var(--st-accent)] ring-2 ring-[var(--st-accent)]/40"
                                        : "border-[var(--st-border)] bg-[var(--st-card-well)] hover:border-[var(--st-accent)]"
                                    }`}
                                  >
                                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/40">
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={studioAsset(SCENE_THUMBNAILS[scene.id])}
                                        alt={scene.name}
                                        loading="lazy"
                                        decoding="async"
                                        style={{
                                          objectPosition:
                                            SCENE_THUMBNAIL_POSITIONS[scene.id] ?? "center center",
                                        }}
                                        className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                                          scene.id.startsWith("pixel-")
                                            ? "studio-pixel"
                                            : ""
                                        }`}
                                      />
                                      {scene.animated && (
                                        <span className="absolute top-2 left-2 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white backdrop-blur-sm">
                                          GIF
                                        </span>
                                      )}
                                      {selected && (
                                        <span className="absolute top-2 right-2 rounded-full bg-[var(--st-accent)] px-2 py-0.5 text-[10px] font-semibold text-[var(--st-on-accent)]">
                                          Active
                                        </span>
                                      )}
                                    </div>
                                    <div className="p-2.5">
                                      <p className="truncate font-semibold text-[var(--st-ink)]">
                                        {scene.name}
                                      </p>
                                      <p className="mt-0.5 truncate text-[10px] text-[var(--st-ink-muted)]">
                                        {scene.credit}
                                      </p>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>

                      {nextCategory && (
                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            data-next-scene-folder={nextCategory.id}
                            onClick={() => setSceneFolder(nextCategory.id)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--st-border)] bg-white/[0.06] px-3 py-1 text-[11px] font-medium text-[var(--st-ink)] transition-colors hover:border-white/40 hover:bg-white/[0.12]"
                          >
                            {nextCategory.id === "meow" && <PawIcon className="h-3 w-3" />}
                            {nextCategory.id === "scenery" && <ImageIcon className="h-3 w-3" />}
                            <span>Go to {nextCategory.label} for more &rarr;</span>
                          </button>
                        </div>
                      )}
                        </section>
                      );
                    })()}

                    {/* Local Browser IndexedDB Media Vault */}
                    <section className="space-y-2.5 border-t border-[var(--st-border)] pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--st-ink-muted)]">
                            My Local Wallpapers, GIFs & Videos
                          </h4>
                          <p className="mt-0.5 text-[11px] text-[var(--st-ink-muted)]">
                            Saved inside browser IndexedDB (never uploaded to any server).
                          </p>
                        </div>
                        <input
                          ref={bgUploadRef}
                          type="file"
                          accept="image/*,video/mp4,video/webm,video/quicktime"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) onUploadBg(f);
                          }}
                        />
                        <button
                          type="button"
                          disabled={mediaBusy}
                          onClick={() => bgUploadRef.current?.click()}
                          className="studio-btn studio-btn-primary !min-h-8 text-xs"
                        >
                          <UploadIcon className="h-3.5 w-3.5" />
                          <span>
                            {mediaBusy ? "Saving..." : "Upload File"}
                          </span>
                        </button>
                      </div>

                      {bgAssets.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[var(--st-border)] p-4">
                          <CompanionEmptyState
                            companionId={state.companionId}
                            customUrl={activeCompanionUrl}
                            title="No local media saved yet"
                            hint="Upload an aesthetic wallpaper, looping GIF, or study ambiance MP4 above."
                          />
                        </div>
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {bgAssets.map((asset) => {
                            const isActive =
                              state.background.kind === "uploaded-media" &&
                              state.background.uploadedAssetId === asset.id;
                            return (
                              <div
                                key={asset.id}
                                className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 ${
                                  isActive
                                    ? "border-[var(--st-accent)] bg-[var(--st-accent)]/12"
                                    : "border-[var(--st-border)] bg-[var(--st-card-well)]"
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateBackground({
                                      kind: "uploaded-media",
                                      uploadedAssetId: asset.id,
                                    })
                                  }
                                  className="min-w-0 flex-1 text-left"
                                >
                                  <p className="truncate font-semibold">
                                    {asset.name}
                                  </p>
                                  <p className="text-[10px] opacity-70">
                                    {asset.mimeType} · {formatBytes(asset.size)}
                                  </p>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRemoveAsset(asset.id)}
                                  aria-label={`Remove ${asset.name}`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-full opacity-70 hover:bg-white/10 hover:opacity-100"
                                >
                                  <TrashIcon className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    {/* Atmosphere Fine Tuning */}
                    <section className="studio-paper-card space-y-3 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-4">
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--st-ink-muted)]">
                        Backdrop Atmosphere
                      </h4>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <label className="space-y-1.5">
                          <div className="flex justify-between">
                            <span>Dim Scrim</span>
                            <span className="studio-digit font-semibold">
                              {Math.round(state.background.dimOpacity * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={0.8}
                            step={0.05}
                            value={state.background.dimOpacity}
                            onChange={(e) =>
                              onUpdateBackground({
                                dimOpacity: Number(e.target.value),
                              })
                            }
                            className="w-full accent-[var(--st-accent)]"
                          />
                        </label>
                        <label className="space-y-1.5">
                          <div className="flex justify-between">
                            <span>Soft Blur</span>
                            <span className="studio-digit font-semibold">
                              {state.background.blurPx}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={24}
                            step={1}
                            value={state.background.blurPx}
                            onChange={(e) =>
                              onUpdateBackground({ blurPx: Number(e.target.value) })
                            }
                            className="w-full accent-[var(--st-accent)]"
                          />
                        </label>
                        <label className="space-y-1.5">
                          <div className="flex justify-between">
                            <span>Warmth</span>
                            <span className="studio-digit font-semibold">
                              {state.background.warmthFilter}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={40}
                            step={2}
                            value={state.background.warmthFilter}
                            onChange={(e) =>
                              onUpdateBackground({
                                warmthFilter: Number(e.target.value),
                              })
                            }
                            className="w-full accent-[var(--st-accent)]"
                          />
                        </label>
                      </div>
                    </section>

                    {/* Progressive Disclosure: External URL / YouTube / OBS Chroma */}
                    <section className="rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)]">
                      <button
                        type="button"
                        aria-expanded={showExternalBg}
                        onClick={() => setShowExternalBg((o) => !o)}
                        className="flex w-full items-center justify-between px-4 py-3 text-left font-medium hover:bg-white/[0.04]"
                      >
                        <span>Custom YouTube Video, Direct URL, or Chroma Key</span>
                        <ChevronDownIcon
                          className={`h-4 w-4 transition-transform ${
                            showExternalBg ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {showExternalBg && (
                        <div className="grid gap-3 border-t border-[var(--st-border)] p-4 sm:grid-cols-2">
                          <label className="space-y-1.5">
                            <span className="block font-medium">YouTube Backdrop URL</span>
                            <input
                              type="url"
                              value={state.background.youtubeUrl}
                              onChange={(e) =>
                                onUpdateBackground({
                                  kind: "youtube",
                                  youtubeUrl: e.target.value,
                                })
                              }
                              placeholder="https://youtube.com/watch?v=..."
                              className="w-full rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-2.5 py-1.5"
                            />
                          </label>
                          <label className="space-y-1.5">
                            <span className="block font-medium">
                              Direct Image / GIF / MP4 URL
                            </span>
                            <input
                              type="url"
                              value={state.background.mediaUrl}
                              onChange={(e) =>
                                onUpdateBackground({
                                  kind: "media-url",
                                  mediaUrl: e.target.value,
                                })
                              }
                              placeholder="https://.../loop.gif or .mp4"
                              className="w-full rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-2.5 py-1.5"
                            />
                          </label>
                          <div className="space-y-1.5 sm:col-span-2">
                            <span className="block font-medium">
                              Solid Color / OBS Chroma Key
                            </span>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                aria-label="Solid background color"
                                value={state.background.solidColor}
                                onChange={(e) =>
                                  onUpdateBackground({
                                    kind: "solid",
                                    solidColor: e.target.value,
                                  })
                                }
                                className="h-8 w-12 cursor-pointer rounded-lg border border-[var(--st-border)] bg-transparent"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateBackground({
                                    kind: "solid",
                                    solidColor: "#00b140",
                                  })
                                }
                                className="studio-btn !min-h-8 text-xs"
                              >
                                OBS Chroma Green
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </section>
                  </div>
                )}

                {/* SECTION 3: THEMES & TYPOGRAPHY */}
                {section === "appearance" && (
                  <div className="space-y-6">
                    <section className="space-y-2.5">
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--st-ink-muted)]">
                        Color Palette
                      </h4>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {Object.values(STUDIO_THEMES).map((theme) => {
                          const active = state.themeId === theme.id;
                          return (
                            <button
                              key={theme.id}
                              type="button"
                              onClick={() => onSetTheme(theme.id)}
                              className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
                                active
                                  ? "border-[var(--st-accent)] bg-[var(--st-accent)]/12"
                                  : "border-[var(--st-border)] bg-[var(--st-card-well)] hover:border-[var(--st-accent)]"
                              }`}
                            >
                              <span
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15"
                                style={{ backgroundColor: theme.vars.ground }}
                              >
                                <span
                                  className="h-3.5 w-3.5 rounded-full"
                                  style={{ backgroundColor: theme.vars.accent }}
                                />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-[var(--st-ink)]">
                                  {theme.name}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] text-[var(--st-ink-muted)]">
                                  {theme.tagline}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>

                    <section className="space-y-3 border-t border-[var(--st-border)] pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--st-ink-muted)]">
                            Typography & Local Font Vault
                          </h4>
                          <p className="mt-0.5 text-[11px] text-[var(--st-ink-muted)]">
                            Choose a bundled typeface preset or load your own .woff2/.ttf/.otf font privately into browser IndexedDB.
                          </p>
                        </div>
                        <input
                          ref={fontUploadRef}
                          type="file"
                          accept=".woff2,.woff,.ttf,.otf"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) onUploadFont(f);
                          }}
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => fontUploadRef.current?.click()}
                            className="studio-btn studio-btn-primary !min-h-8 text-xs"
                          >
                            <UploadIcon className="h-3.5 w-3.5" />
                            <span>
                              {customFont ? "Replace Font" : "Load Font File"}
                            </span>
                          </button>
                          {customFont && (
                            <button
                              type="button"
                              onClick={onRemoveCustomFont}
                              className="studio-btn !min-h-8 text-xs"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      {customFont && (
                        <p className="text-[11px] text-[var(--st-secondary)]">
                          Loaded in browser: {customFont.fileName} (
                          {formatBytes(customFont.size)})
                        </p>
                      )}

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {Object.values(FONT_CHOICES).map((font) => {
                          const active = state.fontChoice === font.id;
                          return (
                            <button
                              key={font.id}
                              type="button"
                              onClick={() => onSetFont(font.id)}
                              className={`flex flex-col justify-between rounded-2xl border p-3 text-left transition-colors ${
                                active
                                  ? "border-[var(--st-accent)] bg-[var(--st-accent)]/12"
                                  : "border-[var(--st-border)] bg-[var(--st-card-well)] hover:border-[var(--st-accent)]"
                              }`}
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <span
                                  className="text-sm font-semibold"
                                  style={{ fontFamily: font.displayStack }}
                                >
                                  {font.label}
                                </span>
                                <span
                                  className="studio-digit text-base font-bold opacity-85"
                                  style={{ fontFamily: font.digitStack }}
                                >
                                  24:00
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] leading-snug text-[var(--st-ink-muted)]">
                                {font.description}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  </div>
                )}

                {/* SECTION 4: COMPANIONS */}
                {section === "companions" && (
                  <div className="space-y-5">
                    {/* Featured Ring Buddy Card + Quick Interaction Controls */}
                    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3.5">
                      <div className="flex items-center gap-3">
                        <CompanionScene
                          companionId={activeRingComp.id}
                          state="focus"
                          size={48}
                          customUrl={activeCompanionUrl}
                        />
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--st-accent)]">
                            Active Ring Buddy
                          </p>
                          <p className="text-sm font-semibold text-[var(--st-ink)]">
                            {activeRingComp.name}
                          </p>
                          <p className="text-[11px] text-[var(--st-ink-muted)]">
                            Rides your countdown arc cleanly without duplicating below.
                          </p>
                        </div>
                      </div>

                      <input
                        ref={compUploadRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) onUploadCompanion(f);
                        }}
                      />
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={onTossToy}
                          className="studio-btn !min-h-8 text-xs"
                        >
                          Toss Ball
                        </button>
                        <button
                          type="button"
                          onClick={() => onDropProp("bamboo")}
                          className="studio-btn !min-h-8 text-xs"
                        >
                          + Bamboo
                        </button>
                        <button
                          type="button"
                          onClick={() => compUploadRef.current?.click()}
                          className="studio-btn !min-h-8 text-xs"
                        >
                          <UploadIcon className="h-3.5 w-3.5" />
                          <span>Upload GIF</span>
                        </button>
                      </div>
                    </section>

                    <div className="divide-y divide-[var(--st-border)] rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-1">
                      <SettingSwitchRow
                        label="Show subtle floor snacks for active pets"
                        hint="Optional mini prop spots along the floor (kept off by default so scenery stays uncluttered)"
                        checked={state.showCompanionBiomes}
                        onToggle={onToggleBiomes}
                      />
                      <SettingSwitchRow
                        label="Pets can nudge unlocked widgets"
                        hint="Curious companions gently shove unlocked widgets like Live Clock aside while snooping"
                        checked={state.allowWidgetNudging}
                        onToggle={onToggleWidgetNudging}
                      />
                      <SettingSwitchRow
                        label="Pets follow mouse cursor"
                        hint="Roaming companions playfully trail your pointer instead of patrolling on their own"
                        checked={state.followCursor}
                        onToggle={onToggleFollowCursor}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5">
                        <div className="min-w-0">
                          <label
                            htmlFor="companion-dialogue-opacity"
                            className="text-xs font-medium text-[var(--st-ink)]"
                          >
                            Chat Bubble Opacity
                          </label>
                          <p className="mt-0.5 text-[11px] leading-snug text-[var(--st-ink-muted)]">
                            Emoji reactions, story bundles, and rare funny lines float away from other pets (0% hides them).
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            id="companion-dialogue-opacity"
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={state.companionDialogueOpacity}
                            onChange={(e) => onSetDialogueOpacity(Number(e.target.value))}
                            className="w-28 accent-[var(--st-accent)]"
                          />
                          <span className="studio-digit w-9 text-right text-[11px] opacity-80">
                            {Math.round(state.companionDialogueOpacity * 100)}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <section className="space-y-2.5">
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--st-ink-muted)]">
                        All Companions (Choose Ring Buddy or Floor Crew)
                      </h4>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {COMPANION_ROSTER.map((comp) => {
                          const hasRingStyle =
                            state.timerSettings.visualStyle === "companion-ring";
                          const isRingLead = hasRingStyle && state.companionId === comp.id;
                          const isRoaming =
                            !isRingLead &&
                            (state.activeCompanions.includes(comp.id) ||
                              (!hasRingStyle && state.companionId === comp.id));
                          return (
                            <div
                              key={comp.id}
                              className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
                                isRoaming || isRingLead
                                  ? "border-[var(--st-accent)]/70 bg-white/[0.04]"
                                  : "border-[var(--st-border)] bg-[var(--st-card-well)]"
                              }`}
                            >
                              <CompanionScene
                                companionId={comp.id}
                                state="focus"
                                size={52}
                                customUrl={activeCompanionUrl}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="font-semibold text-[var(--st-ink)]">
                                    {comp.name}
                                  </p>
                                  <span className="text-[10px] opacity-55">
                                    {comp.credit}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-[11px] leading-snug text-[var(--st-ink-muted)]">
                                  {comp.description}
                                </p>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isRingLead}
                                    onClick={() => onToggleActiveCompanion(comp.id)}
                                    aria-label={`Toggle floor roaming for ${comp.name}`}
                                    aria-pressed={isRoaming}
                                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium transition-colors ${
                                      isRingLead
                                        ? "cursor-default border-[var(--st-border)] opacity-55"
                                        : isRoaming
                                        ? "border-[var(--st-accent)] bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                                        : "border-[var(--st-border)] opacity-80 hover:opacity-100"
                                    }`}
                                  >
                                    {isRingLead
                                      ? "On Ring Only"
                                      : isRoaming
                                      ? "Roaming: On"
                                      : "Add to Screen"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onSetCompanion(comp.id)}
                                    aria-label={`Set ${comp.name} as ring buddy`}
                                    aria-pressed={isRingLead}
                                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium transition-colors ${
                                      isRingLead
                                        ? "border-white/70 bg-white/20 text-[var(--st-ink)]"
                                        : "border-[var(--st-border)] opacity-80 hover:opacity-100"
                                    }`}
                                  >
                                    {isRingLead ? "Ring Buddy" : "Set Ring Buddy"}
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {compAssets.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {compAssets.map((c) => (
                            <span
                              key={c.id}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--st-border)] px-2.5 py-1 text-[11px]"
                            >
                              {c.name}
                              <button
                                type="button"
                                onClick={() => onRemoveAsset(c.id)}
                                aria-label={`Remove ${c.name}`}
                                className="opacity-70 hover:opacity-100"
                              >
                                <TrashIcon className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>
                )}

                {/* SECTION 5: TIMER & SCIENCE RULES */}
                {section === "timer" && (
                  <div className="space-y-5">
                    <section className="studio-paper-card space-y-3 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-4">
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--st-ink-muted)]">
                        Pomodoro & Flowtime Intervals
                      </h4>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="space-y-1.5">
                          <span className="font-medium">Pomodoro Focus (min)</span>
                          <NumericDraftInput
                            min={1}
                            max={180}
                            value={state.timerSettings.pomodoroFocusMinutes}
                            onCommit={(next) =>
                              onUpdateTimerSettings(
                                { pomodoroFocusMinutes: next },
                                true
                              )
                            }
                            className="studio-digit w-full rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-3 py-2 font-semibold"
                          />
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-medium">Short Break (min)</span>
                          <NumericDraftInput
                            min={1}
                            max={60}
                            value={state.timerSettings.pomodoroShortBreakMinutes}
                            onCommit={(next) =>
                              onUpdateTimerSettings(
                                { pomodoroShortBreakMinutes: next },
                                true
                              )
                            }
                            className="studio-digit w-full rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-3 py-2 font-semibold"
                          />
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-medium">Long Break (min)</span>
                          <NumericDraftInput
                            min={1}
                            max={90}
                            value={state.timerSettings.pomodoroLongBreakMinutes}
                            onCommit={(next) =>
                              onUpdateTimerSettings(
                                { pomodoroLongBreakMinutes: next },
                                true
                              )
                            }
                            className="studio-digit w-full rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-3 py-2 font-semibold"
                          />
                        </label>

                        <label className="space-y-1.5">
                          <span className="font-medium">
                            Flowtime Earned Break Ratio
                          </span>
                          <select
                            value={state.timerSettings.flowtimeBreakRatio}
                            onChange={(e) =>
                              onUpdateTimerSettings({
                                flowtimeBreakRatio: Number(e.target.value),
                              })
                            }
                            className="w-full rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-3 py-2"
                          >
                            <option value={0.15}>15% (1.5m per 10m)</option>
                            <option value={0.2}>20% (1m per 5m, balanced)</option>
                            <option value={0.25}>
                              25% (5m per 20m, deep recovery)
                            </option>
                          </select>
                        </label>
                      </div>
                    </section>

                    <section className="divide-y divide-[var(--st-border)] rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-1.5">
                      <SettingSwitchRow
                        label="Auto-start next Pomodoro phase"
                        hint="Flows smoothly from focus into break without breaking momentum"
                        checked={state.timerSettings.autoStartNext}
                        onToggle={() =>
                          onUpdateTimerSettings({
                            autoStartNext: !state.timerSettings.autoStartNext,
                          })
                        }
                      />
                      <SettingSwitchRow
                        label="Hourly water & posture chime during 24h mode"
                        hint="Plays a soft singing bowl chime every 60 minutes without pausing"
                        checked={state.timerSettings.hourlyCheckpointNudge}
                        onToggle={() =>
                          onUpdateTimerSettings({
                            hourlyCheckpointNudge:
                              !state.timerSettings.hourlyCheckpointNudge,
                          })
                        }
                      />
                      <SettingSwitchRow
                        label="60-second Active Recall prompt on completion"
                        hint="Saves a quick memory dump + Zeigarnik resume hook after each block"
                        checked={state.science.promptRecallOnComplete}
                        onToggle={() =>
                          onUpdateSciencePrompt(
                            !state.science.promptRecallOnComplete
                          )
                        }
                      />
                    </section>

                    {(() => {
                      const hyd = state.hydration ?? DEFAULT_HYDRATION_STATE;
                      return (
                        <section className="studio-paper-card space-y-3 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-4">
                          <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--st-ink-muted)]">
                            Hydration &amp; Break Sip Cadence
                          </h4>
                          <div className="grid gap-3 sm:grid-cols-3">
                            <label className="space-y-1.5">
                              <span className="font-medium">Daily Water Goal (ml)</span>
                              <NumericDraftInput
                                min={500}
                                max={6000}
                                step={100}
                                value={hyd.dailyGoalMl}
                                onCommit={(next) =>
                                  onUpdateHydrationSettings({ dailyGoalMl: next })
                                }
                                className="studio-digit w-full rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-3 py-2 font-semibold"
                              />
                            </label>

                            <label className="space-y-1.5">
                              <span className="font-medium">Bottle / Glass Size</span>
                              <select
                                value={hyd.vesselSizeMl}
                                onChange={(e) =>
                                  onUpdateHydrationSettings({
                                    vesselSizeMl: Number(e.target.value),
                                  })
                                }
                                className="w-full rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-3 py-2"
                              >
                                {BOTTLE_VESSEL_PRESETS_ML.map((ml) => (
                                  <option key={ml} value={ml}>
                                    {ml >= 1000 ? "1 Liter Jug" : `${ml} ml`}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="space-y-1.5">
                              <span className="font-medium">Active Focus Cap (min)</span>
                              <NumericDraftInput
                                min={20}
                                max={120}
                                step={5}
                                value={hyd.intervalMinutes}
                                onCommit={(next) =>
                                  onUpdateHydrationSettings({ intervalMinutes: next })
                                }
                                className="studio-digit w-full rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-3 py-2 font-semibold"
                              />
                            </label>
                          </div>

                          <div className="space-y-2 border-t border-[var(--st-border)] pt-3">
                            <p className="text-[11px] font-medium text-[var(--st-ink)]">
                              Desk Vessel &amp; Liquid Theme
                            </p>
                            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                              {HYDRATION_VESSEL_STYLES.map((item) => {
                                const selected =
                                  (hyd.vesselStyle ?? "bottle") === item.id;
                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() =>
                                      onUpdateHydrationSettings({
                                        vesselStyle: item.id,
                                      })
                                    }
                                    title={item.hint}
                                    className={`rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                                      selected
                                        ? "border-[var(--st-accent)] bg-[var(--st-accent)]/20 text-[var(--st-ink)]"
                                        : "border-[var(--st-border)] bg-[var(--st-card-well)] text-[var(--st-ink-muted)] hover:border-[var(--st-accent)]"
                                    }`}
                                  >
                                    {item.label}
                                  </button>
                                );
                              })}
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {(
                                  Object.keys(HYDRATION_LIQUID_THEMES) as Array<
                                    keyof typeof HYDRATION_LIQUID_THEMES
                                  >
                                ).map((key) => {
                                  const swatch = HYDRATION_LIQUID_THEMES[key];
                                  const selected =
                                    (hyd.liquidTheme ?? "sky") === key;
                                  return (
                                    <button
                                      key={key}
                                      type="button"
                                      onClick={() =>
                                        onUpdateHydrationSettings({
                                          liquidTheme: key,
                                        })
                                      }
                                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                        selected
                                          ? "border-[var(--st-accent)] bg-white/15 text-[var(--st-ink)]"
                                          : "border-[var(--st-border)] bg-[var(--st-card-well)] text-[var(--st-ink-muted)] hover:border-[var(--st-accent)]"
                                      }`}
                                    >
                                      <span
                                        className="h-2.5 w-2.5 rounded-full border border-white/50"
                                        style={{ backgroundColor: swatch.glow }}
                                      />
                                      <span>{swatch.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                              <div className="flex items-center gap-1">
                                {(
                                  [
                                    { id: "auto", label: "Auto Ink" },
                                    { id: "chalk", label: "Chalk" },
                                    { id: "ink", label: "Dark Ink" },
                                  ] as const
                                ).map((tone) => (
                                  <button
                                    key={tone.id}
                                    type="button"
                                    onClick={() =>
                                      onUpdateHydrationSettings({
                                        inkTone: tone.id,
                                      })
                                    }
                                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                      (hyd.inkTone ?? "auto") === tone.id
                                        ? "border-[var(--st-accent)] bg-[var(--st-accent)]/20 text-[var(--st-ink)]"
                                        : "border-[var(--st-border)] bg-[var(--st-card-well)] text-[var(--st-ink-muted)]"
                                    }`}
                                  >
                                    {tone.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="divide-y divide-[var(--st-border)] rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-1">
                            <SettingSwitchRow
                              label="Smart hydration break reminders"
                              hint="Prompts during break boundaries or after the active-focus cap without interrupting mid-block"
                              checked={hyd.remindersEnabled}
                              onToggle={() =>
                                onUpdateHydrationSettings({
                                  remindersEnabled: !hyd.remindersEnabled,
                                })
                              }
                            />
                            <SettingSwitchRow
                              label="Gentle water droplet chime"
                              hint="Plays a quiet drop tone when a hydration check-in opens (muted when audio is off)"
                              checked={hyd.chimeOnReminder}
                              onToggle={() =>
                                onUpdateHydrationSettings({
                                  chimeOnReminder: !hyd.chimeOnReminder,
                                })
                              }
                            />
                          </div>

                          {/* Watercolor Sanctuary Spirits & Evolving Trees Unlock Gallery */}
                          {(() => {
                            const m =
                              hydrationMetrics ??
                              computeHydrationMetrics(hyd, getLocalDateKey());
                            return (
                              <div className="space-y-2.5 border-t border-[var(--st-border)] pt-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <p className="text-[11px] font-semibold text-[var(--st-ink)]">
                                      Watercolor Spirits &amp; Evolving Trees ({m.unlockedSpiritIds.length}/8)
                                    </p>
                                    <p className="text-[10px] text-[var(--st-ink-muted)]">
                                      Complete daily water goals to unlock companions and evolve your sanctuary canopy. Decreasing water shrinks &amp; parches them live.
                                    </p>
                                  </div>
                                  <span className="studio-digit rounded-full border border-[var(--st-border)] bg-[var(--st-card-well)] px-2.5 py-0.5 text-[10px] font-bold">
                                    {m.totalGoalsCompleted} Goal Day{m.totalGoalsCompleted === 1 ? "" : "s"} · Stage {m.evolutionStage}
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                  {WATER_SPIRIT_CATALOG.map((item) => {
                                    const unlocked = m.unlockedSpiritIds.includes(item.id);
                                    const selected = m.activeSpirit.id === item.id;
                                    return (
                                      <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => {
                                          if (onSelectWaterSpirit) {
                                            onSelectWaterSpirit(item.id);
                                          } else if (unlocked) {
                                            onUpdateHydrationSettings({
                                              activeSpiritId: item.id,
                                            });
                                          }
                                        }}
                                        className={`flex flex-col items-center rounded-2xl border p-2 text-center transition-all ${
                                          selected
                                            ? "border-[var(--st-accent)] bg-white/10 ring-1 ring-[var(--st-accent)]"
                                            : unlocked
                                            ? "border-[var(--st-border)] bg-[var(--st-card-well)] hover:border-[var(--st-accent)]"
                                            : "border-[var(--st-border)] bg-[var(--st-card-well)] opacity-65"
                                        }`}
                                      >
                                        <WatercolorChibiSprite
                                          spiritId={item.id}
                                          vitality={unlocked ? m.vitality : "dehydrated"}
                                          evolutionStage={m.evolutionStage}
                                          showTree
                                          size={60}
                                          locked={!unlocked}
                                        />
                                        <p className="mt-1 text-[11px] font-semibold leading-tight text-[var(--st-ink)]">
                                          {item.name}
                                        </p>
                                        <p className="text-[9.5px] opacity-70">
                                          {unlocked
                                            ? selected
                                              ? `Active · ${item.treeName}`
                                              : item.treeName
                                            : `Unlock at ${item.unlockGoalsNeeded} goal${item.unlockGoalsNeeded === 1 ? "" : "s"}`}
                                        </p>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })()}
                        </section>
                      );
                    })()}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </StudioDialog>
  );
}
