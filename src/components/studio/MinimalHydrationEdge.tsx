"use client";

import React, { useEffect, useRef, useState } from "react";
import { WatercolorChibiSprite } from "@/components/studio/WatercolorChibiArt";
import {
  HydrationEvolutionLadder,
  WateryProgressBar,
} from "@/components/studio/WateryProgressBar";
import {
  computeSpiritDisplayVitality,
  formatWaterVolume,
  HYDRATION_LIQUID_THEMES,
  WATER_SPIRIT_CATALOG,
  type HydrationMetrics,
} from "@/lib/studio/hydration";
import type {
  HydrationLogEntry,
  HydrationShiftEvent,
  HydrationState,
  HydrationVitality,
  WaterSpiritId,
} from "@/types/studio";

interface MinimalHydrationEdgeProps {
  visible: boolean;
  bottleWidgetVisible: boolean;
  hydration: HydrationState;
  metrics: HydrationMetrics;
  shift?: HydrationShiftEvent | null;
  reminderDue?: boolean;
  onLogWater: (deltaMl: number, source?: HydrationLogEntry["source"]) => void;
  onSetTodayMl: (targetMl: number, source?: HydrationLogEntry["source"]) => void;
  onSelectSpirit?: (spiritId: WaterSpiritId) => void;
  onUndoWater: () => void;
  onToggleBottleWidget: () => void;
  onOpenHydrationSettings: () => void;
}

/**
 * Chosen Watercolor Spirit guardian perched calmly on the side edge whenever
 * the vessel card is tucked away. Pairs the evolved spirit artwork with a clean
 * liquid evolution bar and opens a cohesive paper Sanctuary slip on click.
 */
export function MinimalHydrationEdge({
  visible,
  bottleWidgetVisible,
  hydration,
  metrics,
  shift,
  reminderDue = false,
  onLogWater,
  onSetTodayMl,
  onSelectSpirit,
  onUndoWater,
  onToggleBottleWidget,
  onOpenHydrationSettings,
}: MinimalHydrationEdgeProps) {
  const [expanded, setExpanded] = useState(false);
  const [showSpiritPicker, setShowSpiritPicker] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!expanded) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setExpanded(false);
        setShowSpiritPicker(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpanded(false);
        setShowSpiritPicker(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [expanded]);

  if (!visible || bottleWidgetVisible || hydration.showSideCompanion === false) return null;

  const spirit = metrics.activeSpirit;
  const fillFraction = Math.max(
    0,
    Math.min(1, metrics.todayMl / Math.max(1, metrics.goalMl))
  );
  const goalMet = metrics.todayMl >= metrics.goalMl;
  const liquidKey = hydration.liquidTheme ?? "sky";
  const liquidTheme = HYDRATION_LIQUID_THEMES[liquidKey] ?? HYDRATION_LIQUID_THEMES.sky;
  const sideStyle = hydration.sideProgressStyle ?? "minimal-bar";
  const atmosphereEnabled = hydration.spiritAtmosphereEnabled !== false;
  const stageRoman =
    metrics.evolutionStage === 3 ? "III" : metrics.evolutionStage === 2 ? "II" : "I";
  const ringR = 30;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - fillFraction);

  const companionVitality: HydrationVitality = computeSpiritDisplayVitality(
    hydration,
    metrics.progressPct,
    {
      reminderDue,
      isDecreasing: shift?.direction === "down",
    }
  );
  const needsSipCue = companionVitality === "dehydrated";

  const statusLine =
    shift?.direction === "down"
      ? "Intake dipped — top up when ready"
      : reminderDue
      ? "Good moment for a couple sips"
      : needsSipCue
      ? "Quiet thirst cue · Take a sip"
      : goalMet
      ? `${metrics.rawPct}% today · Flourishing!`
      : metrics.todayMl === 0
      ? `Resting beside you · ${formatWaterVolume(metrics.goalMl, hydration.unit)} goal`
      : `${metrics.rawPct}% toward daily goal`;

  return (
    <div
      ref={rootRef}
      className="pointer-events-auto fixed right-3 top-3 z-40 sm:right-3.5 sm:top-1/2 sm:-translate-y-1/2"
    >
      {/* Expanded Frosted-Paper Spirit Companion & Hydration Slip */}
      {expanded && (
        <div
          role="dialog"
          aria-label="Spirit Companion & Hydration"
          className="studio-paper-slip kx-origin-menu kx-mask-reveal origin-top-right sm:origin-right absolute right-0 top-20 w-80 max-w-[calc(100vw-1.5rem)] p-3.5 text-xs sm:right-20 sm:top-1/2 sm:max-w-[calc(100vw-6rem)] sm:-translate-y-1/2"
        >
          <div className="flex items-center justify-between gap-2.5 border-b border-[var(--st-border)] pb-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <WatercolorChibiSprite
                spiritId={spirit.id}
                vitality={companionVitality}
                evolutionStage={metrics.evolutionStage}
                progressPct={metrics.rawPct}
                atmosphereEnabled={atmosphereEnabled}
                size={56}
                pose={goalMet ? "celebrate" : needsSipCue ? "sleep" : "idle"}
              />
              <div className="min-w-0">
                <p className="studio-display truncate text-sm font-semibold leading-tight">
                  {spirit.name}
                </p>
                <p className="mt-0.5 text-[10.5px] opacity-75">
                  Stage {stageRoman} · {metrics.evolutionTitle}
                </p>
                <p className="mt-0.5 text-[10px] font-medium text-[var(--st-accent)]">
                  {statusLine}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                setShowSpiritPicker(false);
              }}
              aria-label="Collapse spirit companion panel"
              className="kx-fitts-hit flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--st-border)] bg-[var(--st-card-well)] text-xs opacity-75 transition hover:opacity-100"
            >
              ×
            </button>
          </div>

          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="studio-digit">
                {formatWaterVolume(metrics.todayMl, hydration.unit)} /{" "}
                {formatWaterVolume(metrics.goalMl, hydration.unit)}
              </span>
              <span className="studio-digit opacity-75">
                {goalMet
                  ? `${metrics.rawPct}% · +${metrics.todayXp} XP`
                  : `${formatWaterVolume(metrics.remainingMl, hydration.unit, true)} left`}
              </span>
            </div>
            <WateryProgressBar
              hydration={hydration}
              metrics={metrics}
              shift={shift}
              compact
              onSetTodayMl={onSetTodayMl}
            />
            <HydrationEvolutionLadder hydration={hydration} metrics={metrics} compact />
          </div>

          <div className="mt-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onLogWater(150, "quick-sip")}
              className="studio-sketch-btn flex-1 border-[var(--st-border)] bg-[var(--st-card-well)] px-2 py-1.5 text-[10.5px] font-semibold hover:border-[var(--st-accent)]"
            >
              +150 ml
            </button>
            <button
              type="button"
              onClick={() => onLogWater(250, "quick-sip")}
              className="studio-sketch-btn flex-1 border-[var(--st-border)] bg-[var(--st-card-well)] px-2 py-1.5 text-[10.5px] font-bold hover:border-[var(--st-accent)]"
            >
              +250 ml
            </button>
            <button
              type="button"
              onClick={() => onLogWater(metrics.vesselMl, "quick-sip")}
              className="studio-sketch-btn flex-1 border-transparent bg-[var(--st-accent)] px-2 py-1.5 text-[10.5px] font-bold text-[var(--st-on-accent)] transition hover:brightness-105"
            >
              +{metrics.vesselMl >= 1000 ? "1L" : metrics.vesselMl}
            </button>
          </div>

          {/* Quick Spirit Switcher directly inside the side companion slip */}
          <div className="mt-3 border-t border-[var(--st-border)] pt-2.5">
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <button
                type="button"
                onClick={() => setShowSpiritPicker((s) => !s)}
                className="font-semibold text-[var(--st-accent)] hover:underline"
              >
                {showSpiritPicker
                  ? "Hide Spirits"
                  : `Switch Spirit (${metrics.unlockedSpiritIds.length}/8)`}
              </button>
              <div className="flex items-center gap-2.5">
                {metrics.todayMl > 0 && (
                  <button
                    type="button"
                    onClick={onUndoWater}
                    className="font-semibold opacity-75 hover:opacity-100"
                  >
                    Undo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onToggleBottleWidget();
                    setExpanded(false);
                  }}
                  className="font-semibold opacity-75 hover:opacity-100"
                >
                  Vessel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(false);
                    onOpenHydrationSettings();
                  }}
                  className="font-semibold text-[var(--st-accent)] hover:underline"
                >
                  Style
                </button>
              </div>
            </div>

            <div
              className={`kx-accordion ${showSpiritPicker ? "is-open" : ""}`}
              aria-hidden={!showSpiritPicker}
            >
              <div className="kx-accordion-inner">
                <div className="mt-2 grid grid-cols-4 gap-1.5 rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] p-1.5">
                  {WATER_SPIRIT_CATALOG.map((item) => {
                    const unlocked = metrics.unlockedSpiritIds.includes(item.id);
                    const selected = spirit.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        tabIndex={showSpiritPicker ? 0 : -1}
                        onClick={() => {
                          if (onSelectSpirit) {
                            onSelectSpirit(item.id);
                          }
                        }}
                        title={
                          unlocked
                            ? `${item.name} (${item.treeName})`
                            : `Unlock at ${item.unlockGoalsNeeded} goal day${item.unlockGoalsNeeded === 1 ? "" : "s"}`
                        }
                        className={`flex flex-col items-center rounded-lg border p-1 transition ${
                          selected
                            ? "border-[var(--st-accent)] bg-[var(--st-chip-bg)] ring-1 ring-[var(--st-accent)]"
                            : "border-transparent opacity-80 hover:opacity-100"
                        }`}
                      >
                        <WatercolorChibiSprite
                          spiritId={item.id}
                          vitality={unlocked ? "hydrated" : "dehydrated"}
                          evolutionStage={metrics.evolutionStage}
                          size={32}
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
          </div>
        </div>
      )}

      {/* Wide Volumetric Mist Field around Baize Mist Kirin (extends gently over a large area without hard edges) */}
      {spirit.id === "mist-kirin" && atmosphereEnabled && !needsSipCue && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 -right-12 -top-36 -bottom-36 z-0 overflow-visible"
          style={{ opacity: goalMet ? 0.96 : Math.max(0.52, fillFraction * 0.88) }}
        >
          {/* Outer broad pearl-cyan highland mist bank */}
          <div
            className="wc-kirin-mist-orbit absolute inset-0 rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(circle at 68% 50%, rgba(224,242,254,0.42) 0%, rgba(186,230,253,0.24) 36%, rgba(153,246,228,0.12) 60%, transparent 78%)",
            }}
          />
          {/* Mid-layer drifting jade-silver mist veil */}
          <div
            className="wc-kirin-mist-veil absolute inset-6 rounded-full blur-2xl"
            style={{
              background:
                "radial-gradient(ellipse at 60% 58%, rgba(255,255,255,0.44) 0%, rgba(165,243,252,0.26) 44%, rgba(186,230,253,0.1) 68%, transparent 86%)",
            }}
          />
          {/* Inner pearl third-eye mist luminescence */}
          <div
            className="wc-kirin-orb-pulse absolute left-[28%] top-[24%] h-40 w-40 rounded-full blur-2xl"
            style={{
              background:
                "radial-gradient(circle, rgba(240,249,255,0.52) 0%, rgba(153,246,228,0.22) 52%, transparent 78%)",
            }}
          />
        </div>
      )}

      {/* Background-Free Transparent Side Sanctuary Companion + Aesthetic Progress Mode */}
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        data-magnetic="4"
        aria-label={`${spirit.name} Stage ${stageRoman} hydration companion (${formatWaterVolume(
          metrics.todayMl,
          hydration.unit
        )} of ${formatWaterVolume(metrics.goalMl, hydration.unit)}). Click to expand.`}
        title={`${spirit.name} · Stage ${stageRoman} (${metrics.evolutionTitle}): ${formatWaterVolume(
          metrics.todayMl,
          hydration.unit
        )} / ${formatWaterVolume(metrics.goalMl, hydration.unit)} (${metrics.rawPct}%)`}
        className="group relative flex flex-col items-center gap-1 rounded-2xl border-0 bg-transparent p-1 transition-transform duration-200 hover:scale-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--st-accent)]"
      >
        {/* Ambient Elemental Glow (subtle normally, radiates softly in aura-glow mode or at 100%) */}
        {(sideStyle === "aura-glow" || goalMet) && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full transition-all duration-700"
            style={{
              background: `radial-gradient(circle, ${liquidTheme.glow}${
                sideStyle === "aura-glow"
                  ? goalMet
                    ? "70"
                    : fillFraction >= 0.5
                    ? "48"
                    : "24"
                  : "38"
              } 0%, transparent 72%)`,
              transform: `scale(${sideStyle === "aura-glow" ? 0.9 + fillFraction * 0.35 : 1.05})`,
              filter: "blur(8px)",
            }}
          />
        )}

        {/* Sprite Container (optionally framed by a hairline transparent arc when circular mode is chosen) */}
        <div className="relative flex items-center justify-center">
          {sideStyle === "circular" && (
            <svg
              viewBox="0 0 68 68"
              aria-hidden="true"
              className="pointer-events-none absolute inset-[-5px] h-[calc(100%+10px)] w-[calc(100%+10px)] -rotate-90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
            >
              <circle
                cx="34"
                cy="34"
                r={ringR}
                fill="none"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="1.8"
              />
              {fillFraction > 0 && (
                <circle
                  cx="34"
                  cy="34"
                  r={ringR}
                  fill="none"
                  stroke={liquidTheme.glow}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  style={{ transition: "stroke-dashoffset 480ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                />
              )}
            </svg>
          )}

          <WatercolorChibiSprite
            spiritId={spirit.id}
            vitality={companionVitality}
            evolutionStage={metrics.evolutionStage}
            progressPct={metrics.rawPct}
            atmosphereEnabled={atmosphereEnabled}
            pose={goalMet ? "celebrate" : needsSipCue ? "sleep" : "idle"}
            size={64}
            className="relative z-10 drop-shadow-[0_6px_14px_rgba(0,0,0,0.34)]"
          />
        </div>

        {/* Minimal Aesthetic Hairline Liquid Bar or Clean Floating Percentage */}
        {sideStyle === "minimal-bar" && (
          <div className="-mt-1 flex flex-col items-center gap-0.5">
            <div className="h-[3.5px] w-11 overflow-hidden rounded-full bg-white/22 shadow-[0_1px_4px_rgba(0,0,0,0.45)]">
              <div
                className="h-full rounded-full transition-[width] duration-500 ease-out"
                style={{
                  width: `${Math.round(fillFraction * 100)}%`,
                  background: `linear-gradient(90deg, ${liquidTheme.deep}, ${liquidTheme.mid}, ${liquidTheme.top})`,
                  boxShadow: `0 0 6px ${liquidTheme.glow}`,
                }}
              />
            </div>
            <span
              className="studio-digit text-[9.5px] font-bold tracking-tight text-white/90"
              style={{ textShadow: "0 1px 4px rgba(0,0,0,0.85)" }}
            >
              {metrics.rawPct}%
            </span>
          </div>
        )}

        {(sideStyle === "pct-only" || sideStyle === "aura-glow") && (
          <span
            className={`studio-digit -mt-1 text-[10px] font-bold tracking-tight text-white/95 transition-opacity ${
              sideStyle === "aura-glow" && !goalMet
                ? "opacity-75 group-hover:opacity-100"
                : "opacity-95"
            }`}
            style={{ textShadow: "0 1px 5px rgba(0,0,0,0.9)" }}
          >
            {metrics.rawPct}%
          </span>
        )}

        {sideStyle === "circular" && (
          <span
            className="studio-digit text-[9.5px] font-bold tracking-tight text-white/90"
            style={{ textShadow: "0 1px 4px rgba(0,0,0,0.85)" }}
          >
            {metrics.rawPct}%
          </span>
        )}

        {reminderDue && (
          <span
            aria-hidden="true"
            className="absolute right-1 top-1 z-20 h-2.5 w-2.5 rounded-full bg-[var(--st-accent)] ring-2 ring-black/45 animate-pulse"
          />
        )}
      </button>
    </div>
  );
}
