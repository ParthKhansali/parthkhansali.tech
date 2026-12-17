"use client";

import { useState } from "react";
import { SlidingTabGroup } from "@/components/ui/SlidingTabGroup";
import { StudioDialog } from "@/components/studio/StudioDialog";
import { DropletIcon } from "@/components/studio/StudyIcons";
import { WatercolorChibiSprite } from "@/components/studio/WatercolorChibiArt";
import {
  HydrationEvolutionLadder,
  WateryProgressBar,
} from "@/components/studio/WateryProgressBar";
import {
  BOTTLE_VESSEL_PRESETS_ML,
  DAILY_GOAL_PRESETS_ML,
  formatWaterVolume,
  HYDRATION_LIQUID_THEMES,
  HYDRATION_VESSEL_STYLES,
  WATER_SPIRIT_CATALOG,
  type HydrationMetrics,
} from "@/lib/studio/hydration";
import type {
  HydrationShiftEvent,
  HydrationState,
  WaterSpiritId,
} from "@/types/studio";

interface HydrationSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  hydration: HydrationState;
  metrics: HydrationMetrics;
  shift?: HydrationShiftEvent | null;
  bottleWidgetVisible: boolean;
  signedIn: boolean;
  onSetWaterTodayMl: (targetMl: number, source?: "manual" | "bottle-drag") => void;
  onUpdateSettings: (patch: Partial<HydrationState>) => void;
  onSelectSpirit: (spiritId: WaterSpiritId) => void;
  onToggleBottleWidget: () => void;
  onTestNudge: () => void;
  onOpenLeaderboardCard: () => void;
}

const SIP_PRESETS_ML = [150, 200, 250, 350] as const;
const REMINDER_INTERVALS = [25, 35, 45, 60, 75, 90] as const;

export function HydrationSettingsDialog({
  open,
  onClose,
  hydration,
  metrics,
  shift,
  bottleWidgetVisible,
  signedIn,
  onSetWaterTodayMl,
  onUpdateSettings,
  onSelectSpirit,
  onToggleBottleWidget,
  onTestNudge,
  onOpenLeaderboardCard,
}: HydrationSettingsDialogProps) {
  const [tab, setTab] = useState<"evolution" | "vessel" | "goals">("evolution");
  const spirit = metrics.activeSpirit;
  const liquidKey = hydration.liquidTheme ?? "sky";
  const theme = HYDRATION_LIQUID_THEMES[liquidKey] ?? HYDRATION_LIQUID_THEMES.sky;
  const sideVisible = hydration.showSideCompanion !== false;

  return (
    <StudioDialog
      open={open}
      onClose={onClose}
      title="Water & Spirit Sanctuary"
      subtitle="Customize your watercolor companion, evolution tracking, desk vessel, and break reminders. Drag header to inspect live."
    >
      <div className="space-y-4 text-xs">
        {/* Live Interactive Sanctuary Preview Header */}
        <div className="studio-paper-card space-y-3 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <WatercolorChibiSprite
                spiritId={spirit.id}
                vitality={metrics.vitality}
                evolutionStage={metrics.evolutionStage}
                size={64}
                pose={metrics.todayMl >= metrics.goalMl ? "celebrate" : "idle"}
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="studio-display truncate text-base font-bold">
                    {spirit.name}
                  </h3>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                    style={{
                      background: `linear-gradient(135deg, ${theme.deep}, ${theme.mid})`,
                      color: "#ffffff",
                    }}
                  >
                    Stage {metrics.evolutionStage === 3 ? "III" : metrics.evolutionStage === 2 ? "II" : "I"} · {metrics.evolutionTitle}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-snug opacity-75">
                  {spirit.tagline}
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="studio-digit text-sm font-bold">
                {formatWaterVolume(metrics.todayMl, hydration.unit)} /{" "}
                {formatWaterVolume(metrics.goalMl, hydration.unit)}
              </p>
              <p className="text-[10.5px] opacity-70">
                {metrics.hydrationStreakDays}d streak · {metrics.totalGoalsCompleted} goal day{metrics.totalGoalsCompleted === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          <WateryProgressBar
            hydration={hydration}
            metrics={metrics}
            shift={shift}
            onSetTodayMl={(ml, src) =>
              onSetWaterTodayMl(ml, src === "bottle-drag" ? "bottle-drag" : "manual")
            }
          />
          <HydrationEvolutionLadder hydration={hydration} metrics={metrics} />
        </div>

        {/* Section Tabs */}
        <SlidingTabGroup<"evolution" | "vessel" | "goals">
          ariaLabel="Water customization tabs"
          activeId={tab}
          onChange={setTab}
          buttonClassName="rounded-full px-3.5 py-1.5 text-[11px] font-semibold"
          items={[
            { id: "evolution", label: "Companion & Evolution" },
            { id: "vessel", label: "Vessel & Palette" },
            { id: "goals", label: "Goals & Nudges" },
          ]}
        />

        {tab === "evolution" && (
          <div className="space-y-4">
            {/* 3-Stage Companion Evolution Path */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-75">
                  Evolution Stages for {spirit.name}
                </h4>
                <span className="text-[10.5px] opacity-70">
                  {metrics.unlockedSpiritIds.length}/8 companions unlocked
                </span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {([1, 2, 3] as const).map((st) => {
                  const active = metrics.evolutionStage === st;
                  const unlockedStage = metrics.evolutionStage >= st;
                  const ruleText =
                    st === 1
                      ? "Child form · Start"
                      : st === 2
                      ? "Youth form · 100% or 2G"
                      : "Final form · 125% or 5G";
                  return (
                    <div
                      key={st}
                      className={`studio-paper-card flex flex-col items-center rounded-2xl border p-3 text-center transition ${
                        active
                          ? "border-[var(--st-accent)] bg-[var(--st-accent)]/12 ring-1 ring-[var(--st-accent)]/40"
                          : unlockedStage
                          ? "border-[var(--st-border)] bg-[var(--st-card-well)]"
                          : "border-[var(--st-border)] bg-[var(--st-card-well)] opacity-70"
                      }`}
                    >
                      <span className="mb-1 rounded-full border border-[var(--st-border)] bg-[var(--st-surface)] px-2 py-0.5 text-[9.5px] font-bold">
                        {active ? `Current · Stage ${st}` : unlockedStage ? `Unlocked · Stage ${st}` : `Preview · Stage ${st}`}
                      </span>
                      <WatercolorChibiSprite
                        spiritId={spirit.id}
                        vitality={st === 3 ? "blooming" : "hydrated"}
                        evolutionStage={st}
                        progressPct={st === 3 ? 125 : st === 2 ? 100 : 40}
                        atmosphereEnabled={hydration.spiritAtmosphereEnabled !== false}
                        size={74}
                      />
                      <p className="mt-1.5 text-xs font-bold">{spirit.stageTitles[st - 1]}</p>
                      <p className="mt-0.5 text-[10px] leading-snug opacity-70">{ruleText}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Floating Side Companion & Elemental Atmosphere Controls */}
            <div className="space-y-3 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">Floating Side Companion</p>
                  <p className="text-[10.5px] opacity-70">
                    Floats cleanly with zero box background when the canvas vessel is hidden.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={sideVisible}
                  onClick={() => onUpdateSettings({ showSideCompanion: !sideVisible })}
                  className={`kx-toggle inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 ${
                    sideVisible
                      ? "border-[var(--st-accent)] bg-[var(--st-accent)] justify-end"
                      : "border-[var(--st-border)] bg-[var(--st-surface)] justify-start"
                  }`}
                >
                  <span className="kx-toggle__thumb h-4.5 w-4.5 rounded-full bg-white shadow" />
                </button>
              </div>

              {sideVisible && (
                <div className="space-y-1.5 border-t border-[var(--st-border)] pt-2.5">
                  <p className="text-[11px] font-semibold opacity-80">
                    Progress Indicator Style
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {(
                      [
                        { id: "minimal-bar", label: "Minimal Bar", hint: "Slim liquid line + %" },
                        { id: "aura-glow", label: "Aura Glow", hint: "Glows as goal rises" },
                        { id: "circular", label: "Clean Ring", hint: "Hairline outline arc" },
                        { id: "pct-only", label: "% Only", hint: "Pure spirit + %" },
                      ] as const
                    ).map((opt) => {
                      const activeOpt =
                        (hydration.sideProgressStyle ?? "minimal-bar") === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onUpdateSettings({ sideProgressStyle: opt.id })}
                          className={`rounded-xl border px-2.5 py-2 text-left transition ${
                            activeOpt
                              ? "border-[var(--st-accent)] bg-[var(--st-accent)]/15 ring-1 ring-[var(--st-accent)]/40"
                              : "border-[var(--st-border)] bg-[var(--st-surface)] opacity-85 hover:opacity-100"
                          }`}
                        >
                          <p className="text-[10.5px] font-bold">{opt.label}</p>
                          <p className="text-[9.5px] opacity-65">{opt.hint}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--st-border)] pt-2.5">
                <div>
                  <p className="font-semibold">
                    Elemental Atmosphere ({spirit.effectName})
                  </p>
                  <p className="text-[10.5px] opacity-70">
                    Gentle rainfall, drifting petals, fireflies, or tide mist blooming around hydrated spirits at 100%.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={hydration.spiritAtmosphereEnabled !== false}
                  onClick={() =>
                    onUpdateSettings({
                      spiritAtmosphereEnabled:
                        hydration.spiritAtmosphereEnabled === false,
                    })
                  }
                  className={`kx-toggle inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 ${
                    hydration.spiritAtmosphereEnabled !== false
                      ? "border-[var(--st-accent)] bg-[var(--st-accent)] justify-end"
                      : "border-[var(--st-border)] bg-[var(--st-surface)] justify-start"
                  }`}
                >
                  <span className="kx-toggle__thumb h-4.5 w-4.5 rounded-full bg-white shadow" />
                </button>
              </div>
            </div>

            {/* 8 Watercolor Sanctuary Spirits */}
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-75">
                Choose Your Companion
              </h4>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {WATER_SPIRIT_CATALOG.map((item) => {
                  const unlocked = metrics.unlockedSpiritIds.includes(item.id);
                  const selected = spirit.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectSpirit(item.id)}
                      title={
                        unlocked
                          ? `${item.name} · ${item.tagline}`
                          : `Complete ${item.unlockGoalsNeeded} daily water goals to unlock ${item.name}`
                      }
                      className={`flex flex-col items-center rounded-2xl border p-2.5 text-center transition ${
                        selected
                          ? "border-[var(--st-accent)] bg-[var(--st-accent)]/15 ring-1 ring-[var(--st-accent)]"
                          : unlocked
                          ? "border-[var(--st-border)] bg-[var(--st-card-well)] hover:border-[var(--st-accent)]"
                          : "border-[var(--st-border)] bg-[var(--st-card-well)] opacity-60"
                      }`}
                    >
                      <WatercolorChibiSprite
                        spiritId={item.id}
                        vitality={unlocked ? metrics.vitality : "dehydrated"}
                        evolutionStage={metrics.evolutionStage}
                        progressPct={metrics.rawPct}
                        atmosphereEnabled={hydration.spiritAtmosphereEnabled !== false}
                        scaleByStage={false}
                        size={56}
                        locked={!unlocked}
                      />
                      <span className="mt-1 w-full truncate text-[11px] font-bold">
                        {item.name}
                      </span>
                      <span className="text-[9.5px] opacity-70">
                        {unlocked
                          ? selected
                            ? "Active"
                            : item.treeName
                          : `Unlock: ${item.unlockGoalsNeeded} Goals`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === "vessel" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-3.5 py-2.5">
              <div>
                <p className="font-semibold">Interactive Canvas Vessel Widget</p>
                <p className="text-[10.5px] opacity-70">
                  Drag directly up or down inside the vessel to pour or adjust water intake.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleBottleWidget}
                className={`studio-btn !min-h-8 px-3.5 text-[11px] ${
                  bottleWidgetVisible ? "border-[var(--st-accent)]" : ""
                }`}
              >
                {bottleWidgetVisible ? "Hide Vessel" : "Show Vessel on Desk"}
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-75">
                Desk Vessel Style
              </h4>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {HYDRATION_VESSEL_STYLES.map((item) => {
                  const selected = (hydration.vesselStyle ?? "bottle") === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onUpdateSettings({ vesselStyle: item.id })}
                      className={`rounded-2xl border p-3 text-left transition ${
                        selected
                          ? "border-[var(--st-accent)] bg-[var(--st-accent)]/15 ring-1 ring-[var(--st-accent)]/40"
                          : "border-[var(--st-border)] bg-[var(--st-card-well)] hover:border-[var(--st-accent)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold">{item.label}</span>
                        {selected && (
                          <span className="rounded-full bg-[var(--st-accent)] px-1.5 py-0.5 text-[9px] font-bold text-[var(--st-on-accent)]">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[10.5px] opacity-70">{item.hint}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-75">
                Liquid Tint &amp; Ripples
              </h4>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {(
                  Object.keys(HYDRATION_LIQUID_THEMES) as Array<
                    keyof typeof HYDRATION_LIQUID_THEMES
                  >
                ).map((key) => {
                  const swatch = HYDRATION_LIQUID_THEMES[key];
                  const selected = liquidKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onUpdateSettings({ liquidTheme: key })}
                      className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                        selected
                          ? "border-[var(--st-accent)] bg-[var(--st-accent)]/15"
                          : "border-[var(--st-border)] bg-[var(--st-card-well)] hover:border-[var(--st-accent)]"
                      }`}
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-full border border-white/50 shadow-sm"
                        style={{
                          background: `linear-gradient(135deg, ${swatch.deep}, ${swatch.mid}, ${swatch.top})`,
                        }}
                      />
                      <span className="font-semibold">{swatch.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3">
                <p className="text-[11px] font-semibold opacity-80">Sketch Line Contrast</p>
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: "auto", label: "Auto" },
                      { id: "chalk", label: "Chalk Light" },
                      { id: "ink", label: "Sepia Ink" },
                    ] as const
                  ).map((tone) => (
                    <button
                      key={tone.id}
                      type="button"
                      onClick={() => onUpdateSettings({ inkTone: tone.id })}
                      className={`flex-1 rounded-lg py-1.5 text-[10.5px] font-semibold ${
                        (hydration.inkTone ?? "auto") === tone.id
                          ? "bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                          : "border border-[var(--st-border)] bg-[var(--st-surface)] opacity-80 hover:opacity-100"
                      }`}
                    >
                      {tone.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3">
                <p className="text-[11px] font-semibold opacity-80">Volume Unit</p>
                <div className="flex gap-1.5">
                  {(["ml", "oz"] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => onUpdateSettings({ unit })}
                      className={`flex-1 rounded-lg py-1.5 text-[10.5px] font-semibold uppercase ${
                        hydration.unit === unit
                          ? "bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                          : "border border-[var(--st-border)] bg-[var(--st-surface)] opacity-80 hover:opacity-100"
                      }`}
                    >
                      {unit === "ml" ? "Milliliters (ml / L)" : "Fluid Ounces (oz)"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "goals" && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Daily Hydration Target</span>
                <span className="studio-digit font-bold text-[var(--st-accent)]">
                  {formatWaterVolume(metrics.goalMl, hydration.unit)}
                </span>
              </div>
              <input
                type="range"
                min={500}
                max={6000}
                step={100}
                aria-label="Daily water goal"
                value={metrics.goalMl}
                onChange={(e) =>
                  onUpdateSettings({ dailyGoalMl: Number(e.target.value) })
                }
                className="w-full accent-[var(--st-accent)]"
              />
              <div className="flex flex-wrap gap-1.5">
                {DAILY_GOAL_PRESETS_ML.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onUpdateSettings({ dailyGoalMl: g })}
                    className={`rounded-full px-3 py-1 text-[10.5px] font-semibold ${
                      metrics.goalMl === g
                        ? "bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                        : "border border-[var(--st-border)] bg-[var(--st-surface)] opacity-80 hover:opacity-100"
                    }`}
                  >
                    {(g / 1000).toFixed(1)}L
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3.5">
                <span className="block font-semibold">Primary Bottle / Vessel Size</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {BOTTLE_VESSEL_PRESETS_ML.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => onUpdateSettings({ vesselSizeMl: v })}
                      className={`rounded-xl py-1.5 text-[11px] font-semibold ${
                        metrics.vesselMl === v
                          ? "bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                          : "border border-[var(--st-border)] bg-[var(--st-surface)] opacity-85 hover:opacity-100"
                      }`}
                    >
                      {v >= 1000 ? "1 Liter Jug" : `${v} ml`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3.5">
                <span className="block font-semibold">Break Check-in Sip Amount</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {SIP_PRESETS_ML.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => onUpdateSettings({ sipPresetMl: s })}
                      className={`rounded-xl py-1.5 text-[11px] font-semibold ${
                        (hydration.sipPresetMl || 200) === s
                          ? "bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                          : "border border-[var(--st-border)] bg-[var(--st-surface)] opacity-85 hover:opacity-100"
                      }`}
                    >
                      +{s} ml
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">Smart Break-Window Nudges</p>
                  <p className="text-[10.5px] opacity-70">
                    Never interrupts active Pomodoro sprints; gently nudges when your break starts or after extended continuous study.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={hydration.remindersEnabled}
                  onClick={() =>
                    onUpdateSettings({ remindersEnabled: !hydration.remindersEnabled })
                  }
                  className={`kx-toggle inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 ${
                    hydration.remindersEnabled
                      ? "border-[var(--st-accent)] bg-[var(--st-accent)] justify-end"
                      : "border-[var(--st-border)] bg-[var(--st-surface)] justify-start"
                  }`}
                >
                  <span className="kx-toggle__thumb h-4.5 w-4.5 rounded-full bg-white shadow" />
                </button>
              </div>

              <div className="space-y-1.5 border-t border-[var(--st-border)] pt-2.5">
                <span className="block text-[11px] font-semibold opacity-80">
                  Focus Stretch Cap Before Nudge
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {REMINDER_INTERVALS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => onUpdateSettings({ intervalMinutes: mins })}
                      className={`rounded-full px-3 py-1 text-[10.5px] font-semibold ${
                        hydration.intervalMinutes === mins
                          ? "bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                          : "border border-[var(--st-border)] bg-[var(--st-surface)] opacity-80 hover:opacity-100"
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--st-border)] pt-2.5">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={hydration.chimeOnReminder}
                    onChange={(e) =>
                      onUpdateSettings({ chimeOnReminder: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--st-accent)]"
                  />
                  <span>Gentle droplet sound on nudge</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onTestNudge();
                      onClose();
                    }}
                    className="studio-btn !min-h-8 px-3 text-[11px]"
                  >
                    <DropletIcon className="h-3.5 w-3.5" />
                    <span>Preview Break Nudge</span>
                  </button>
                  {signedIn && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenLeaderboardCard();
                      }}
                      className="studio-btn !min-h-8 px-3 text-[11px]"
                    >
                      Leaderboard Card
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudioDialog>
  );
}
