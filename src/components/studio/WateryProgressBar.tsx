"use client";

import React, { useId, useMemo, useRef, useState } from "react";
import { rubberBandValue } from "@/lib/kinetic";
import {
  formatWaterVolume,
  HYDRATION_LIQUID_THEMES,
  type HydrationMetrics,
} from "@/lib/studio/hydration";
import type {
  HydrationLogEntry,
  HydrationShiftEvent,
  HydrationState,
} from "@/types/studio";

interface WateryProgressBarProps {
  hydration: HydrationState;
  metrics: HydrationMetrics;
  shift?: HydrationShiftEvent | null;
  onSetTodayMl: (targetMl: number, source?: HydrationLogEntry["source"]) => void;
  compact?: boolean;
  className?: string;
}

/**
 * Interactive hand-sketched watery scrub bar:
 * drag or click directly along the stream to decrease OR increase daily water intake.
 * Animates splashing bubbles when increasing and draining ripples when decreasing.
 */
export function WateryProgressBar({
  hydration,
  metrics,
  shift,
  onSetTodayMl,
  compact = false,
  className = "",
}: WateryProgressBarProps) {
  const trackId = useId().replace(/:/g, "");
  const railRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<{ ml: number; overshootPx: number } | null>(null);
  const dragMl = dragState?.ml ?? null;
  const overshootPx = dragState?.overshootPx ?? 0;

  const liquidKey = hydration.liquidTheme ?? "sky";
  const theme = HYDRATION_LIQUID_THEMES[liquidKey] ?? HYDRATION_LIQUID_THEMES.sky;
  const overdriveFloor = Math.min(
    6000,
    Math.round((metrics.goalMl * 1.5) / 100) * 100
  );
  const maxBarMl =
    metrics.todayMl >= metrics.goalMl
      ? Math.min(6000, Math.max(overdriveFloor, metrics.todayMl + 300))
      : Math.max(metrics.goalMl, metrics.todayMl);
  const activeMl = dragMl ?? metrics.todayMl;
  const fillRatio = maxBarMl > 0 ? Math.max(0, Math.min(1, activeMl / maxBarMl)) : 0;
  const fillPct = Math.round(fillRatio * 100);
  const goalMarkerX =
    maxBarMl > metrics.goalMl
      ? Math.round((metrics.goalMl / maxBarMl) * 220)
      : null;
  const stepMl = 50;

  const recentDir = useMemo(() => {
    if (dragMl !== null) {
      if (dragMl > metrics.todayMl) return "up" as const;
      if (dragMl < metrics.todayMl) return "down" as const;
      return null;
    }
    return shift ? shift.direction : null;
  }, [dragMl, metrics.todayMl, shift]);

  const ratioToDrag = (clientX: number): { ml: number; overshootPx: number } => {
    const el = railRef.current;
    if (!el) return { ml: metrics.todayMl, overshootPx: 0 };
    const rect = el.getBoundingClientRect();
    if (rect.width <= 4) return { ml: metrics.todayMl, overshootPx: 0 };
    const rawOffset = clientX - rect.left;
    const dampedOffset = rubberBandValue(rawOffset, 0, rect.width, 28);
    const edgePull =
      rawOffset < 0
        ? dampedOffset
        : rawOffset > rect.width
        ? dampedOffset - rect.width
        : 0;
    const frac = Math.max(0, Math.min(1, rawOffset / rect.width));
    return {
      ml: Math.round((frac * maxBarMl) / 25) * 25,
      overshootPx: edgePull * 0.45,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    setDragState(ratioToDrag(e.clientX));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    setDragState(ratioToDrag(e.clientX));
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    const nextMl = ratioToDrag(e.clientX).ml;
    setDragState(null);
    if (nextMl !== metrics.todayMl) {
      onSetTodayMl(nextMl, "bottle-drag");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      next = Math.max(0, metrics.todayMl - stepMl);
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      next = Math.min(6000, metrics.todayMl + stepMl);
    } else if (e.key === "PageDown") {
      next = Math.max(0, metrics.todayMl - 250);
    } else if (e.key === "PageUp") {
      next = Math.min(6000, metrics.todayMl + 250);
    }
    if (next !== null) {
      e.preventDefault();
      onSetTodayMl(next, "manual");
    }
  };

  const deltaPreview = dragMl !== null ? dragMl - metrics.todayMl : 0;

  return (
    <div className={`select-none ${className}`}>
      <div className="flex items-center gap-1.5">
        {/* Decrease button on left so lessening is always 1-tap or scrub */}
        <button
          type="button"
          onClick={() => onSetTodayMl(Math.max(0, metrics.todayMl - 100), "manual")}
          disabled={metrics.todayMl <= 0}
          aria-label="Decrease logged water by 100 ml"
          title="Decrease water (-100 ml)"
          className="studio-sketch-btn flex h-7 w-7 shrink-0 items-center justify-center bg-[var(--st-chip-bg)] text-xs font-bold disabled:opacity-35"
        >
          −
        </button>

        {/* Interactive Watery Stream Track */}
        <div
          ref={railRef}
          role="slider"
          tabIndex={0}
          aria-label="Interactive daily water stream bar"
          aria-valuemin={0}
          aria-valuemax={maxBarMl}
          aria-valuenow={activeMl}
          aria-valuetext={`${formatWaterVolume(activeMl, hydration.unit)} of ${formatWaterVolume(
            metrics.goalMl,
            hydration.unit
          )}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onKeyDown={handleKeyDown}
          style={{ touchAction: "none" }}
          className={`relative flex-1 cursor-ew-resize overflow-visible outline-none focus-visible:ring-2 focus-visible:ring-[var(--st-accent)] ${
            compact ? "h-6" : "h-7"
          }`}
        >
          <svg
            viewBox="0 0 220 28"
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`${trackId}-liq`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor={theme.deep} />
                <stop offset="55%" stopColor={theme.mid} />
                <stop offset="100%" stopColor={theme.top} />
              </linearGradient>
              <clipPath id={`${trackId}-clip`}>
                <path d="M 8 5 C 60 3.6 160 6.2 212 5 C 216.5 5 217 23 212 23 C 160 24.4 60 21.8 8 23 C 3 23 3 5 8 5 Z" />
              </clipPath>
            </defs>

            {/* Parchment Watercolor Hollow Vessel Channel */}
            <path
              d="M 8 5 C 60 3.6 160 6.2 212 5 C 216.5 5 217 23 212 23 C 160 24.4 60 21.8 8 23 C 3 23 3 5 8 5 Z"
              fill="rgba(255, 252, 244, 0.14)"
            />

            {/* Liquid Fill Clipped Inside Sketch Rim */}
            <g clipPath={`url(#${trackId}-clip)`}>
              <rect
                x="0"
                y="0"
                width={Math.max(0, fillRatio * 220)}
                height="28"
                fill={`url(#${trackId}-liq)`}
                style={{ transition: dragMl !== null ? "none" : "width 340ms cubic-bezier(0.22, 1, 0.36, 1)" }}
              />

              {/* Animated shimmering wave crest inside the bar */}
              {fillRatio > 0.03 && (
                <g className="studio-water-wave">
                  <path
                    d="M -20 9 Q -5 6 10 9 T 40 9 T 70 9 T 100 9 T 130 9 T 160 9 T 190 9 T 220 9 T 250 9 L 250 28 L -20 28 Z"
                    fill={theme.crest}
                    fillOpacity="0.28"
                    transform={`translate(${Math.min(0, (fillRatio - 1) * 220)}, 0)`}
                  />
                </g>
              )}

              {/* Floating watery bubbles */}
              {fillRatio > 0.15 && (
                <g fill="#ffffff" fillOpacity="0.72">
                  <circle cx={Math.max(18, fillRatio * 90)} cy="16" r="1.7" />
                  <circle cx={Math.max(28, fillRatio * 145)} cy="11" r="1.3" />
                  <circle cx={Math.max(36, fillRatio * 188)} cy="17.5" r="2" />
                </g>
              )}

              {/* Subtle 50% milestone notch and 100% goal notch when pouring beyond goal */}
              <line x1="110" y1="6" x2="110" y2="11" stroke="rgba(255,255,255,0.42)" strokeWidth="1.2" />
              {goalMarkerX !== null && (
                <line
                  x1={goalMarkerX}
                  y1="4.5"
                  x2={goalMarkerX}
                  y2="23.5"
                  stroke="#fde68a"
                  strokeOpacity="0.9"
                  strokeWidth="1.8"
                  strokeDasharray="2.5 2"
                />
              )}
            </g>

            {/* Hand-drawn sepia/ink outline */}
            <path
              d="M 8 5 C 60 3.6 160 6.2 212 5 C 216.5 5 217 23 212 23 C 160 24.4 60 21.8 8 23 C 3 23 3 5 8 5 Z"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.65"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>

          {/* Draggable Water Droplet Bead Thumb */}
          <div
            key={shift?.id ?? 0}
            aria-hidden="true"
            style={{
              left: `calc(${fillPct}% - 10px)`,
              transform: `translate3d(${overshootPx.toFixed(1)}px, -50%, 0)`,
              transition:
                dragMl !== null
                  ? "none"
                  : "left 340ms cubic-bezier(0.22, 1, 0.36, 1), transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className={`pointer-events-none absolute top-1/2 ${
              recentDir === "down" ? "wc-drain-drop" : recentDir === "up" || recentDir === "bloom" ? "wc-splash-burst kx-pulse-once" : ""
            }`}
          >
            <svg viewBox="0 0 22 24" className="h-5 w-5 drop-shadow">
              <path
                d="M 11 2 C 11 2 4 10 4 15 a 7 7 0 0 0 14 0 C 18 10 11 2 11 2 Z"
                fill={recentDir === "down" ? "#d6d3d1" : theme.crest}
                stroke="#38251d"
                strokeWidth="1.8"
              />
              <circle cx="9" cy="14" r="1.6" fill="#ffffff" fillOpacity="0.85" />
            </svg>
          </div>

          {/* Live Scrub Change Pill */}
          {dragMl !== null && (
            <div
              className="studio-vessel-pill pointer-events-none -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 text-[10px] font-bold"
              style={{ position: "absolute" }}
            >
              {formatWaterVolume(dragMl, hydration.unit)}
              {deltaPreview !== 0 && ` (${deltaPreview > 0 ? "+" : ""}${deltaPreview} ml)`}
            </div>
          )}
        </div>

        {/* Increase button on right */}
        <button
          type="button"
          onClick={() => onSetTodayMl(Math.min(6000, metrics.todayMl + 100), "manual")}
          aria-label="Increase logged water by 100 ml"
          title="Increase water (+100 ml)"
          className="studio-sketch-btn flex h-7 w-7 shrink-0 items-center justify-center bg-[var(--st-chip-bg)] text-xs font-bold"
        >
          +
        </button>
      </div>
    </div>
  );
}

/**
 * Unmistakable 3-stage watercolor companion evolution & daily Dew XP track.
 * Replaces abstract circular spinners with tangible Stage I -> II -> III milestones.
 */
export function HydrationEvolutionLadder({
  hydration,
  metrics,
  compact = false,
}: {
  hydration: HydrationState;
  metrics: HydrationMetrics;
  compact?: boolean;
}) {
  const liquidKey = hydration.liquidTheme ?? "sky";
  const theme = HYDRATION_LIQUID_THEMES[liquidKey] ?? HYDRATION_LIQUID_THEMES.sky;
  const stage = metrics.evolutionStage;
  const spec = metrics.activeSpirit;

  // Map progress continuously across Stage I (0..100%), Stage II (100..125% or 2G), Stage III (5G or 125%)
  const barPct =
    stage === 3
      ? 100
      : stage === 2
      ? Math.max(58, Math.min(96, 54 + Math.round((metrics.rawPct / 125) * 42)))
      : Math.max(8, Math.min(48, Math.round((metrics.rawPct / 100) * 48)));

  const stages: Array<{ id: 1 | 2 | 3; roman: string; title: string; rule: string }> = [
    { id: 1, roman: "I", title: spec.stageTitles[0], rule: "Start" },
    { id: 2, roman: "II", title: spec.stageTitles[1], rule: "100% / 2G" },
    { id: 3, roman: "III", title: spec.stageTitles[2], rule: "125% / 5G" },
  ];

  const nextHint =
    stage === 1
      ? metrics.todayMl < metrics.goalMl
        ? `Drink ${formatWaterVolume(metrics.remainingMl, hydration.unit, true)} to bloom Stage II (${spec.stageTitles[1]})`
        : `Reach 125% or 2 goals to awaken Stage II`
      : stage === 2
      ? metrics.rawPct < 125
        ? `Pour to 125% today (or 5 goal days) to ascend to ${spec.stageTitles[2]}`
        : `Ascended by goal streak`
      : metrics.nextLockedSpirit
      ? `${metrics.nextLockedSpirit.goalsRemaining} more daily goal${metrics.nextLockedSpirit.goalsRemaining === 1 ? "" : "s"} unlocks ${metrics.nextLockedSpirit.spirit.name}`
      : `Full Sanctuary Aura · Lv.${metrics.spiritLevel}`;

  return (
    <div
      className={`rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] ${
        compact ? "px-2.5 py-2" : "px-3 py-2.5"
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[10.5px]">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <span
            className="inline-flex h-4 min-w-[1.35rem] items-center justify-center rounded-full px-1 text-[9px] font-bold"
            style={{
              background: `linear-gradient(135deg, ${theme.deep}, ${theme.mid})`,
              color: "#ffffff",
            }}
          >
            {stage === 3 ? "III" : stage === 2 ? "II" : "I"}
          </span>
          <span className="truncate">{metrics.evolutionTitle}</span>
        </span>
        <span className="studio-digit shrink-0 text-[10px] font-bold opacity-80">
          Lv.{metrics.spiritLevel} · +{metrics.todayXp} XP
        </span>
      </div>

      {/* Continuous Liquid Evolution Bar with Stage I -> II -> III Gems */}
      <div className="relative mt-2 pt-0.5">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/15 dark:bg-white/10">
          <div
            className="h-full rounded-full transition-[width] duration-500 ease-out"
            style={{
              width: `${barPct}%`,
              background: `linear-gradient(90deg, ${theme.deep}, ${theme.mid}, ${theme.top})`,
              boxShadow: stage >= 2 ? `0 0 8px ${theme.glow}55` : undefined,
            }}
          />
        </div>
        <div className="mt-1.5 grid grid-cols-3 gap-1">
          {stages.map((st, idx) => {
            const unlockedStage = stage >= st.id;
            const currentStage = stage === st.id;
            return (
              <div
                key={st.id}
                className={`min-w-0 ${
                  idx === 0 ? "text-left" : idx === 1 ? "text-center" : "text-right"
                }`}
              >
                <p
                  className={`truncate text-[9.5px] font-semibold leading-tight ${
                    currentStage
                      ? "text-[var(--st-accent)]"
                      : unlockedStage
                      ? "opacity-90"
                      : "opacity-45"
                  }`}
                >
                  {st.roman}. {st.title}
                </p>
                {!compact && (
                  <p className="text-[8.5px] opacity-55">{st.rule}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-1.5 text-[9.5px] leading-snug opacity-70">{nextHint}</p>
    </div>
  );
}
