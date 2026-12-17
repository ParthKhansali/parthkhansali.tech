"use client";

import React, { useId, useMemo, useRef, useState } from "react";
import type {
  HydrationInkTone,
  HydrationLiquidTheme,
  HydrationLogEntry,
  HydrationShiftEvent,
  HydrationState,
  HydrationVesselStyle,
  WaterSpiritId,
} from "@/types/studio";
import {
  BOTTLE_VESSEL_PRESETS_ML,
  computeSpiritDisplayVitality,
  DAILY_GOAL_PRESETS_ML,
  formatWaterVolume,
  HYDRATION_LIQUID_THEMES,
  type HydrationMetrics,
  WATER_SPIRIT_CATALOG,
} from "@/lib/studio/hydration";
import { FloatingSettingPopover } from "../FloatingSettingPopover";
import { DropletIcon, ResetIcon } from "../StudyIcons";
import { WatercolorChibiSprite } from "../WatercolorChibiArt";
import { WateryProgressBar } from "../WateryProgressBar";

const CHAMBER_TOP_Y = 48;
const CHAMBER_BOTTOM_Y = 198;
const CHAMBER_HEIGHT = CHAMBER_BOTTOM_Y - CHAMBER_TOP_Y;

interface HydrationBottleWidgetProps {
  hydration: HydrationState;
  metrics: HydrationMetrics;
  shift?: HydrationShiftEvent | null;
  width: number;
  height: number;
  filmMode?: boolean;
  arrangeMode?: boolean;
  reminderDue?: boolean;
  onLogWater: (amountMl: number, source?: HydrationLogEntry["source"]) => void;
  onSetTodayMl: (targetMl: number, source?: HydrationLogEntry["source"]) => void;
  onSelectSpirit?: (spiritId: WaterSpiritId) => void;
  onUndo: () => void;
  onUpdateSettings: (patch: Partial<HydrationState>) => void;
  onOpenWaterStyle?: () => void;
}

interface SketchPalette {
  ink: string;
  halo: string;
  subtle: string;
  badgeFill: string;
  badgeText: string;
  badgeSub: string;
}

function getSketchPalette(tone: HydrationInkTone): SketchPalette {
  if (tone === "ink") {
    return {
      ink: "#1c1917",
      halo: "rgba(253, 249, 240, 0.88)",
      subtle: "rgba(28, 25, 23, 0.54)",
      badgeFill: "rgba(253, 248, 238, 0.78)",
      badgeText: "#1c1917",
      badgeSub: "rgba(28, 25, 23, 0.72)",
    };
  }
  if (tone === "chalk") {
    return {
      ink: "#faf7f0",
      halo: "rgba(12, 13, 18, 0.82)",
      subtle: "rgba(250, 247, 240, 0.62)",
      badgeFill: "rgba(14, 15, 20, 0.62)",
      badgeText: "#faf7f0",
      badgeSub: "rgba(250, 247, 240, 0.74)",
    };
  }
  return {
    ink: "var(--st-hyd-ink, #faf7f0)",
    halo: "var(--st-hyd-halo, rgba(12, 13, 18, 0.82))",
    subtle: "var(--st-hyd-subtle, rgba(250, 247, 240, 0.62))",
    badgeFill: "var(--st-hyd-badge, rgba(14, 15, 20, 0.62))",
    badgeText: "var(--st-hyd-ink, #faf7f0)",
    badgeSub: "var(--st-hyd-badge-sub, rgba(250, 247, 240, 0.76))",
  };
}

function DualInkPath({
  d,
  ink,
  halo,
  width = 2.4,
  fill = "none",
  fillOpacity,
  dash,
  wobble = true,
}: {
  d: string;
  ink: string;
  halo: string;
  width?: number;
  fill?: string;
  fillOpacity?: number;
  dash?: string;
  wobble?: boolean;
}) {
  return (
    <g style={wobble ? { filter: "url(#pk-paper-ink)" } : undefined}>
      <path
        d={d}
        fill="none"
        stroke={halo}
        strokeWidth={width + 2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dash}
      />
      <path
        d={d}
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={ink}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dash}
      />
    </g>
  );
}

const CLIP_PATHS: Record<Exclude<HydrationVesselStyle, "plant">, string> = {
  bottle:
    "M 67 45 L 113 45 C 127 56 135 72 135 92 L 135 184 C 135 196 125 203 113 203 L 67 203 C 55 203 45 196 45 184 L 45 92 C 45 72 53 56 67 45 Z",
  tumbler:
    "M 46 50 L 134 50 L 122 190 C 121 198 115 203 107 203 L 73 203 C 65 203 59 198 58 190 Z",
  teacup:
    "M 42 74 C 42 70 132 70 132 74 L 130 144 C 129 182 110 202 87 202 C 64 202 45 182 44 144 Z",
  bowl:
    "M 32 96 C 32 92 148 92 148 96 C 148 162 124 202 90 202 C 56 202 32 162 32 96 Z",
  flask:
    "M 76 48 L 104 48 L 104 76 C 128 89 140 115 140 144 C 140 179 118 203 90 203 C 62 203 40 179 40 144 C 40 115 52 89 76 76 Z",
};

export function HydrationBottleWidget({
  hydration,
  metrics,
  shift,
  width,
  height,
  filmMode = false,
  arrangeMode = false,
  reminderDue = false,
  onLogWater,
  onSetTodayMl,
  onSelectSpirit,
  onUndo,
  onUpdateSettings,
  onOpenWaterStyle,
}: HydrationBottleWidgetProps) {
  const uid = useId();
  const gradId = `hyd-grad-${uid}`;
  const clipId = `hyd-clip-${uid}`;
  const plantPotClipId = `hyd-pot-clip-${uid}`;

  const vesselStyle: HydrationVesselStyle = hydration.vesselStyle ?? "bottle";
  const liquidThemeKey: HydrationLiquidTheme = hydration.liquidTheme ?? "sky";
  const inkTone: HydrationInkTone = hydration.inkTone ?? "auto";
  const theme = HYDRATION_LIQUID_THEMES[liquidThemeKey] ?? HYDRATION_LIQUID_THEMES.sky;
  const palette = useMemo(() => getSketchPalette(inkTone), [inkTone]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const goalBtnRef = useRef<HTMLButtonElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragPointerIdRef = useRef<number | null>(null);

  const [goalMode, setGoalMode] = useState(false);
  const [dragMl, setDragMl] = useState<number | null>(null);
  const [dragGoalMl, setDragGoalMl] = useState<number | null>(null);

  const activeGoalMl = dragGoalMl ?? metrics.goalMl;
  const displayedMl = dragMl ?? metrics.todayMl;
  const overdriveFloorMl = Math.min(
    6000,
    Math.round((activeGoalMl * 1.5) / 100) * 100
  );
  const trackCapMl =
    !goalMode && displayedMl >= activeGoalMl
      ? Math.min(6000, Math.max(overdriveFloorMl, displayedMl + 300))
      : activeGoalMl;

  const visualFraction = goalMode
    ? Math.max(0.08, Math.min(1, (activeGoalMl - 500) / 4000))
    : Math.max(0, Math.min(1, displayedMl / Math.max(1, trackCapMl)));

  const meniscusY = CHAMBER_BOTTOM_Y - visualFraction * CHAMBER_HEIGHT;

  const pointerToMl = (clientY: number): number | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.height <= 0) return null;

    const viewY = ((clientY - rect.top) / rect.height) * 218;
    const clampedY = Math.max(CHAMBER_TOP_Y, Math.min(CHAMBER_BOTTOM_Y, viewY));
    const fraction = (CHAMBER_BOTTOM_Y - clampedY) / CHAMBER_HEIGHT;

    if (goalMode) {
      const rawGoal = 500 + fraction * 4000;
      return Math.max(500, Math.min(4500, Math.round(rawGoal / 100) * 100));
    }

    const cap =
      displayedMl >= activeGoalMl
        ? Math.min(6000, Math.max(overdriveFloorMl, displayedMl + 300))
        : activeGoalMl;
    const rawMl = fraction * cap;
    return Math.max(0, Math.min(cap, Math.round(rawMl / 50) * 50));
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (filmMode || arrangeMode) return;
    const val = pointerToMl(e.clientY);
    if (val === null) return;
    e.stopPropagation();
    dragPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    if (goalMode) {
      setDragGoalMl(val);
    } else {
      setDragMl(val);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragPointerIdRef.current !== e.pointerId) return;
    const val = pointerToMl(e.clientY);
    if (val === null) return;
    if (goalMode) {
      setDragGoalMl(val);
    } else {
      setDragMl(val);
    }
  };

  const commitDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragPointerIdRef.current !== e.pointerId) return;
    dragPointerIdRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}

    if (goalMode) {
      if (dragGoalMl !== null) {
        onUpdateSettings({ dailyGoalMl: dragGoalMl });
        setDragGoalMl(null);
      }
    } else if (dragMl !== null) {
      onSetTodayMl(dragMl, "bottle-drag");
      setDragMl(null);
    }
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (arrangeMode) return;
    const step = goalMode ? 100 : 50;
    let dir = 0;
    if (e.key === "ArrowUp" || e.key === "ArrowRight") dir = 1;
    else if (e.key === "ArrowDown" || e.key === "ArrowLeft") dir = -1;
    else return;
    e.preventDefault();
    if (goalMode) {
      onUpdateSettings({ dailyGoalMl: metrics.goalMl + dir * step });
    } else {
      onLogWater(dir * step, "bottle-drag");
    }
  };

  const compactCard = width < 200 || height < 252;
  const drawerReserve = compactCard ? 92 : 122;
  const svgMaxH = Math.max(96, Math.min(204, height - drawerReserve));
  const goalPct = Math.min(100, Math.round((displayedMl / Math.max(1, activeGoalMl)) * 100));
  const dragDelta = dragMl !== null ? dragMl - metrics.todayMl : 0;
  const effectiveVitality = computeSpiritDisplayVitality(
    hydration,
    goalPct,
    {
      reminderDue,
      isDecreasing: dragDelta < 0 || (!dragMl && shift?.direction === "down"),
    }
  );
  const dryPlant = effectiveVitality === "dehydrated";

  const stemTopY = Math.round(134 - visualFraction * 98);
  const potGaugeY = 196 - visualFraction * 48;

  const activeSpirit = metrics.activeSpirit;
  const spiritSpriteSize = compactCard ? 48 : 68;
  const spiritPose =
    effectiveVitality === "blooming"
      ? "celebrate"
      : effectiveVitality === "dehydrated"
      ? "sleep"
      : "idle";

  return (
    <div
      ref={containerRef}
      className="flex h-full flex-col items-center justify-between gap-1 select-none"
      style={{ color: palette.ink }}
    >
      {/* Floating Top Readout & Goal Control */}
      <div className="flex w-full items-start justify-between gap-1.5">
        <div className="studio-sketch-halo min-w-0">
          <div className="flex items-center gap-1">
            <DropletIcon
              className={`h-3.5 w-3.5 shrink-0 ${reminderDue ? "animate-pulse text-[var(--st-accent)]" : ""}`}
              style={!reminderDue ? { color: theme.glow } : undefined}
            />
            <span className="truncate text-[10px] font-bold uppercase tracking-[0.14em] opacity-90">
              {goalMode ? "Goal Setup" : activeSpirit.name}
            </span>
          </div>
          <p className="studio-digit truncate text-xs font-bold leading-tight">
            {goalMode
              ? `Target ${formatWaterVolume(activeGoalMl, hydration.unit)}`
              : `${formatWaterVolume(displayedMl, hydration.unit, true)} / ${formatWaterVolume(
                  activeGoalMl,
                  hydration.unit,
                  true
                )}`}
          </p>
        </div>

        {!filmMode && (
          <div className="flex shrink-0 items-center gap-1">
            {onOpenWaterStyle && (
              <button
                type="button"
                onClick={onOpenWaterStyle}
                title="Customize companion evolution, vessel style & reminders"
                className="studio-vessel-pill min-h-[24px] shrink-0 px-2 py-0.5 text-[10px] font-semibold opacity-85 hover:opacity-100"
              >
                Style
              </button>
            )}
            <button
              ref={goalBtnRef}
              type="button"
              onClick={() => setGoalMode((g) => !g)}
              aria-pressed={goalMode}
              title={goalMode ? "Return to companion & vessel" : "Switch spirit & set daily goal"}
              className={`studio-vessel-pill min-h-[24px] shrink-0 px-2 py-0.5 text-[10px] font-semibold opacity-85 hover:opacity-100 ${
                goalMode ? "ring-1 ring-[var(--st-accent)] opacity-100" : ""
              }`}
            >
              {goalMode ? "Done" : "Spirit · Goal"}
            </button>
          </div>
        )}
      </div>

      {/* Centerpiece: Active Watercolor Spirit perched beside Hand-Drawn Vessel */}
      <div
        className="studio-sketch-halo relative flex w-full flex-1 items-center justify-center"
        style={{ minHeight: `${svgMaxH}px` }}
      >
        <div
          className="relative flex items-end justify-center"
          style={{ height: `${svgMaxH}px` }}
        >
        <svg
          ref={svgRef}
          data-no-widget-drag={arrangeMode ? undefined : "true"}
          role="slider"
          tabIndex={filmMode ? -1 : 0}
          aria-label={
            goalMode
              ? "Drag vertically to set daily water goal"
              : vesselStyle === "plant"
              ? "Drag vertically to water your desk sprout and log today's hydration"
              : "Drag vertically inside vessel to adjust today's water intake"
          }
          aria-valuemin={goalMode ? 500 : 0}
          aria-valuemax={goalMode ? 4500 : trackCapMl}
          aria-valuenow={goalMode ? activeGoalMl : displayedMl}
          aria-valuetext={formatWaterVolume(goalMode ? activeGoalMl : displayedMl, hydration.unit)}
          viewBox="0 0 180 218"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={commitDrag}
          onPointerCancel={commitDrag}
          onKeyDown={handleSliderKeyDown}
          style={{
            height: `${svgMaxH}px`,
            touchAction: arrangeMode ? "auto" : "none",
          }}
          className={`w-auto max-w-full overflow-visible outline-none ${
            filmMode ? "" : arrangeMode ? "cursor-grab" : "cursor-ns-resize"
          }`}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={theme.top} stopOpacity="0.92" />
              <stop offset="55%" stopColor={theme.mid} stopOpacity="0.9" />
              <stop offset="100%" stopColor={theme.deep} stopOpacity="0.95" />
            </linearGradient>

            {vesselStyle !== "plant" ? (
              <clipPath id={clipId}>
                <path d={CLIP_PATHS[vesselStyle]} />
              </clipPath>
            ) : (
              <clipPath id={plantPotClipId}>
                <path d="M 60 148 L 120 148 L 112 197 C 111 200 107 202 103 202 L 77 202 C 73 202 69 200 68 197 Z" />
              </clipPath>
            )}
          </defs>

          {/* Soft Contact Ground Ellipse */}
          <ellipse cx="90" cy="208" rx="46" ry="4.5" fill="rgba(0,0,0,0.28)" />

          {/* ==================== PLANT / SPROUT ANALOGUE ==================== */}
          {vesselStyle === "plant" && (
            <g>
              {/* Growing / Drooping Stem from Pot Rim */}
              <DualInkPath
                d={
                  dryPlant
                    ? `M 90 140 Q 98 ${Math.round((140 + stemTopY) / 2)} 84 ${Math.min(132, stemTopY + 14)}`
                    : `M 90 140 Q ${visualFraction > 0.5 ? 85 : 93} ${Math.round(
                        (140 + stemTopY) / 2
                      )} 90 ${stemTopY}`
                }
                ink={dryPlant ? "#a39a72" : "#4ade80"}
                halo={palette.halo}
                width={3.2}
              />

              {/* Milestone Leaves */}
              {visualFraction >= 0.08 && (
                <>
                  <DualInkPath
                    d="M 90 128 C 77 126 70 116 74 111 C 79 109 86 119 90 126"
                    ink={palette.ink}
                    halo={palette.halo}
                    fill={dryPlant ? "#a39a72" : "#4ade80"}
                    fillOpacity={0.88}
                    width={1.9}
                  />
                  <DualInkPath
                    d="M 90 124 C 103 121 110 112 106 107 C 101 105 94 115 90 122"
                    ink={palette.ink}
                    halo={palette.halo}
                    fill={dryPlant ? "#938b65" : "#22c55e"}
                    fillOpacity={0.88}
                    width={1.9}
                  />
                </>
              )}

              {visualFraction >= 0.34 && (
                <DualInkPath
                  d="M 88 104 C 66 102 54 88 61 78 C 70 74 83 89 88 100"
                  ink={palette.ink}
                  halo={palette.halo}
                  fill="#4ade80"
                  fillOpacity={0.92}
                  width={2}
                />
              )}

              {visualFraction >= 0.62 && (
                <DualInkPath
                  d="M 91 82 C 113 78 126 63 119 54 C 110 51 96 67 91 79"
                  ink={palette.ink}
                  halo={palette.halo}
                  fill="#22c55e"
                  fillOpacity={0.92}
                  width={2}
                />
              )}

              {visualFraction >= 0.85 && visualFraction < 0.99 && (
                <circle
                  cx="90"
                  cy={stemTopY - 4}
                  r="6"
                  fill={theme.crest}
                  stroke={palette.ink}
                  strokeWidth="1.8"
                />
              )}

              {visualFraction >= 0.99 && (
                <g transform={`translate(90, ${stemTopY})`}>
                  {[0, 60, 120, 180, 240, 300].map((deg) => (
                    <ellipse
                      key={deg}
                      cx="0"
                      cy="-9"
                      rx="5.2"
                      ry="8.5"
                      transform={`rotate(${deg})`}
                      fill={liquidThemeKey === "matcha" ? "#fda4af" : theme.crest}
                      stroke={palette.ink}
                      strokeWidth="1.5"
                    />
                  ))}
                  <circle
                    cx="0"
                    cy="0"
                    r="5.5"
                    fill="#fbbf24"
                    stroke={palette.ink}
                    strokeWidth="1.6"
                  />
                </g>
              )}

              {/* Water Drops Feeding Soil */}
              {!goalMode && visualFraction > 0.04 && (
                <g opacity="0.85">
                  <path
                    d="M 55 44 C 55 44 50 51 50 55 a5 5 0 0 0 10 0 C 60 51 55 44 55 44 Z"
                    fill={theme.glow}
                    stroke={palette.halo}
                    strokeWidth="1.2"
                  />
                  <path
                    d="M 124 62 C 124 62 120 68 120 71 a4 4 0 0 0 8 0 C 128 68 124 62 124 62 Z"
                    fill={theme.top}
                    stroke={palette.halo}
                    strokeWidth="1.1"
                  />
                </g>
              )}

              {/* Terracotta Pot with Hydration Window inside */}
              <g clipPath={`url(#${plantPotClipId})`}>
                <rect x="58" y="146" width="64" height="58" fill="#c26d47" fillOpacity="0.88" />
                <ellipse cx="90" cy="149" rx="29" ry="5" fill="#5c3d2e" />
                <rect
                  x="58"
                  y={potGaugeY}
                  width="64"
                  height={Math.max(0, 206 - potGaugeY)}
                  fill={`url(#${gradId})`}
                  fillOpacity="0.84"
                />
                {visualFraction > 0.03 && (
                  <g className="studio-water-wave">
                    <path
                      d={`M -10 ${potGaugeY} Q 5 ${potGaugeY - 3} 20 ${potGaugeY} T 50 ${potGaugeY} T 80 ${potGaugeY} T 110 ${potGaugeY} T 140 ${potGaugeY} T 170 ${potGaugeY} L 170 ${
                        potGaugeY + 10
                      } L -10 ${potGaugeY + 10} Z`}
                      fill={theme.crest}
                      fillOpacity="0.56"
                    />
                  </g>
                )}
              </g>

              {/* Pot Lip & Body Sketch */}
              <DualInkPath
                d="M 60 148 L 120 148 L 112 197 C 111 200 107 202 103 202 L 77 202 C 73 202 69 200 68 197 Z"
                ink={palette.ink}
                halo={palette.halo}
                width={2.3}
              />
              <DualInkPath
                d="M 55 137 L 125 137 C 127 137 127 147 124 148 L 56 148 C 53 147 53 137 55 137 Z"
                ink={palette.ink}
                halo={palette.halo}
                fill="#d97f54"
                fillOpacity={0.82}
                width={2.2}
              />
            </g>
          )}

          {/* ==================== GLASS VESSELS & ANALOGUES ==================== */}
          {vesselStyle !== "plant" && (
            <g clipPath={`url(#${clipId})`}>
              {/* Translucent Glass Interior Hint so vessel always reads as volume */}
              <rect x="28" y="42" width="128" height="168" fill="rgba(255,255,255,0.06)" />

              {/* Liquid Fill Column */}
              <rect
                x="26"
                y={meniscusY}
                width="130"
                height={Math.max(0, CHAMBER_BOTTOM_Y + 14 - meniscusY)}
                fill={`url(#${gradId})`}
              />

              {/* Double Sine Wave Meniscus */}
              {(visualFraction > 0.015 || goalMode) && (
                <>
                  <g className="studio-water-wave">
                    <path
                      d={`M -20 ${meniscusY} Q -5 ${meniscusY - 4} 10 ${meniscusY} T 40 ${meniscusY} T 70 ${meniscusY} T 100 ${meniscusY} T 130 ${meniscusY} T 160 ${meniscusY} T 190 ${meniscusY} T 220 ${meniscusY} L 220 ${
                        meniscusY + 14
                      } L -20 ${meniscusY + 14} Z`}
                      fill={theme.crest}
                      fillOpacity="0.58"
                    />
                  </g>
                  <g className="studio-water-wave-slow">
                    <path
                      d={`M -20 ${meniscusY + 1.5} Q -5 ${meniscusY + 5} 10 ${meniscusY + 1.5} T 40 ${
                        meniscusY + 1.5
                      } T 70 ${meniscusY + 1.5} T 100 ${meniscusY + 1.5} T 130 ${meniscusY + 1.5} T 160 ${
                        meniscusY + 1.5
                      } T 190 ${meniscusY + 1.5} T 220 ${meniscusY + 1.5} L 220 ${
                        meniscusY + 16
                      } L -20 ${meniscusY + 16} Z`}
                      fill={theme.mid}
                      fillOpacity="0.48"
                    />
                  </g>
                </>
              )}

              {/* Tumbler Floating Ice Cubes */}
              {vesselStyle === "tumbler" && visualFraction > 0.14 && (
                <g opacity="0.9">
                  <rect
                    x="60"
                    y={Math.min(182, meniscusY - 4)}
                    width="19"
                    height="19"
                    rx="4"
                    transform={`rotate(-14 69 ${Math.min(182, meniscusY + 5)})`}
                    fill="rgba(255,255,255,0.44)"
                    stroke={palette.ink}
                    strokeWidth="1.4"
                  />
                  <rect
                    x="94"
                    y={Math.min(184, meniscusY - 1)}
                    width="17"
                    height="17"
                    rx="4"
                    transform={`rotate(16 102 ${Math.min(184, meniscusY + 7)})`}
                    fill="rgba(255,255,255,0.38)"
                    stroke={palette.ink}
                    strokeWidth="1.4"
                  />
                </g>
              )}

              {/* Pond Bowl Floating Origami Paper Boat */}
              {vesselStyle === "bowl" && visualFraction > 0.08 && (
                <g transform={`translate(90, ${Math.min(182, meniscusY - 2)}) rotate(-2)`}>
                  <path
                    d="M -23 -2 L -14 9 L 14 9 L 23 -2 L 7 -2 L 0 -17 L -7 -2 Z"
                    fill="#faf7f0"
                    stroke="#1c1917"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <path d="M 0 -17 L 0 -2" stroke="#1c1917" strokeWidth="1.2" />
                </g>
              )}

              {/* Moon Flask Celestial Sparkles */}
              {vesselStyle === "flask" && visualFraction > 0.18 && (
                <g fill="#fef3c7" stroke={palette.halo} strokeWidth="0.6">
                  <path
                    d={`M 70 ${Math.min(184, meniscusY + 28)} l 2 -5 l 2 5 l 5 2 l -5 2 l -2 5 l -2 -5 l -5 -2 z`}
                  />
                  <circle cx="110" cy={Math.min(188, meniscusY + 42)} r="2.2" />
                </g>
              )}

              {/* Rising Bubbles (bottle / tumbler / flask) */}
              {!goalMode &&
                visualFraction > 0.16 &&
                (vesselStyle === "bottle" ||
                  vesselStyle === "tumbler" ||
                  vesselStyle === "flask") && (
                  <g fill="#ffffff" fillOpacity="0.82" stroke={theme.deep} strokeWidth="0.7">
                    <circle
                      cx="74"
                      cy={Math.min(194, meniscusY + 32)}
                      r="2.3"
                      className="studio-water-bubble"
                    />
                    <circle
                      cx="104"
                      cy={Math.min(196, meniscusY + 44)}
                      r="1.8"
                      className="studio-water-bubble"
                      style={{ animationDelay: "1.1s" }}
                    />
                    <circle
                      cx="90"
                      cy={Math.min(194, meniscusY + 24)}
                      r="1.4"
                      className="studio-water-bubble"
                      style={{ animationDelay: "2.1s" }}
                    />
                  </g>
                )}
            </g>
          )}

          {/* ==================== BESPOKE OUTLINES PER VESSEL ==================== */}
          {vesselStyle === "bottle" && (
            <g>
              <DualInkPath
                d="M 71 14 C 71 10 109 10 109 14 L 107 28 C 107 30 73 30 73 28 Z"
                ink={palette.ink}
                halo={palette.halo}
                fill="rgba(214, 179, 132, 0.72)"
                width={2.1}
              />
              <DualInkPath
                d="M 67 28 L 113 28 C 115 28 115 35 112 36 L 68 36 C 65 35 65 28 67 28 Z"
                ink={palette.ink}
                halo={palette.halo}
                fill="rgba(255,255,255,0.14)"
                width={2}
              />
              <DualInkPath
                d="M 70 36 L 67 45 C 51 56 42 74 42 94 L 42 184 C 42 199 54 206 67 206 L 113 206 C 126 206 138 199 138 184 L 138 94 C 138 74 129 56 113 45 L 110 36"
                ink={palette.ink}
                halo={palette.halo}
                width={2.5}
              />
              <path
                d="M 52 102 C 51 124 51 154 52 174"
                fill="none"
                stroke={palette.subtle}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeDasharray="18 7 6 7"
              />
            </g>
          )}

          {vesselStyle === "tumbler" && (
            <g>
              {/* Angled Straw */}
              <DualInkPath
                d="M 103 44 L 114 14 L 128 11"
                ink={palette.ink}
                halo={palette.halo}
                width={2.8}
              />
              {/* Lid & Tapered Cup Outline */}
              <DualInkPath
                d="M 41 42 L 139 42 C 141 42 141 50 137 50 L 43 50 C 39 50 39 42 41 42 Z"
                ink={palette.ink}
                halo={palette.halo}
                fill="rgba(255,255,255,0.14)"
                width={2.1}
              />
              <DualInkPath
                d="M 45 50 L 57 191 C 58 200 65 206 74 206 L 106 206 C 115 206 122 200 123 191 L 135 50"
                ink={palette.ink}
                halo={palette.halo}
                width={2.5}
              />
            </g>
          )}

          {vesselStyle === "teacup" && (
            <g>
              {/* Rising Steam Wisps */}
              <DualInkPath
                d="M 65 56 Q 60 44 67 33 T 64 16"
                ink={palette.ink}
                halo={palette.halo}
                width={1.8}
              />
              <DualInkPath
                d="M 88 53 Q 94 40 87 28 T 90 12"
                ink={palette.ink}
                halo={palette.halo}
                width={1.8}
              />
              <DualInkPath
                d="M 110 57 Q 105 46 112 36 T 109 21"
                ink={palette.ink}
                halo={palette.halo}
                width={1.6}
              />
              {/* Mug Ear Handle */}
              <DualInkPath
                d="M 131 92 C 154 92 154 148 128 148"
                ink={palette.ink}
                halo={palette.halo}
                width={3.1}
              />
              {/* Mug Body & Rim */}
              <DualInkPath
                d="M 40 72 L 134 72 L 132 146 C 130 185 111 205 87 205 C 63 205 44 185 42 146 Z"
                ink={palette.ink}
                halo={palette.halo}
                width={2.5}
              />
              <ellipse
                cx="87"
                cy="72"
                rx="47"
                ry="6"
                fill="rgba(255,255,255,0.12)"
                stroke={palette.ink}
                strokeWidth="2.1"
              />
            </g>
          )}

          {vesselStyle === "bowl" && (
            <g>
              <DualInkPath
                d="M 30 94 L 150 94 C 150 164 125 205 90 205 C 55 205 30 164 30 94 Z"
                ink={palette.ink}
                halo={palette.halo}
                width={2.6}
              />
              <DualInkPath
                d="M 65 203 Q 90 205 115 203"
                ink={palette.ink}
                halo={palette.halo}
                width={2.4}
              />
              <ellipse
                cx="90"
                cy="94"
                rx="60"
                ry="7"
                fill="rgba(255,255,255,0.1)"
                stroke={palette.ink}
                strokeWidth="2.1"
              />
            </g>
          )}

          {vesselStyle === "flask" && (
            <g>
              <DualInkPath
                d="M 78 22 C 78 18 102 18 102 22 L 101 38 L 79 38 Z"
                ink={palette.ink}
                halo={palette.halo}
                fill="rgba(214, 179, 132, 0.72)"
                width={2}
              />
              <DualInkPath
                d="M 71 40 L 109 40 C 111 40 111 46 108 47 L 72 47 C 69 46 69 40 71 40 Z"
                ink={palette.ink}
                halo={palette.halo}
                fill="rgba(255,255,255,0.14)"
                width={2}
              />
              <DualInkPath
                d="M 75 47 L 75 76 C 50 90 38 115 38 145 C 38 182 61 206 90 206 C 119 206 142 182 142 145 C 142 115 130 90 105 76 L 105 47"
                ink={palette.ink}
                halo={palette.halo}
                width={2.5}
              />
            </g>
          )}

          {/* Ruler Graduation Ticks on Left */}
          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const tickY = Math.round(CHAMBER_BOTTOM_Y - frac * CHAMBER_HEIGHT);
            return (
              <g key={frac}>
                <line
                  x1="28"
                  y1={tickY}
                  x2="38"
                  y2={tickY}
                  stroke={palette.halo}
                  strokeWidth={frac === 1 ? "3.2" : "2.4"}
                  strokeLinecap="round"
                />
                <line
                  x1="28"
                  y1={tickY}
                  x2="38"
                  y2={tickY}
                  stroke={palette.ink}
                  strokeOpacity={frac === 1 ? 0.95 : 0.65}
                  strokeWidth={frac === 1 ? "1.8" : "1.2"}
                  strokeLinecap="round"
                />
                {frac === 0.5 || frac === 1 ? (
                  <text
                    x="25"
                    y={tickY + 3}
                    textAnchor="end"
                    fontSize="8.5"
                    fontWeight={frac === 1 ? "700" : "500"}
                    fill={palette.ink}
                    stroke={palette.halo}
                    strokeWidth="2.4"
                    style={{ paintOrder: "stroke fill" }}
                    className="studio-digit"
                  >
                    {frac === 1
                      ? goalMode
                        ? "4.5L"
                        : `${goalPct}%`
                      : "50%"}
                  </text>
                ) : null}
              </g>
            );
          })}

          {/* Translucent Ink Tag Readout (Floats over vessel without white card glare) */}
          <g
            transform={`translate(58, ${vesselStyle === "plant" ? 156 : vesselStyle === "bowl" ? 132 : 114}) rotate(${
              vesselStyle === "bowl" ? "0" : "-1.5"
            })`}
          >
            <rect
              x="0"
              y="0"
              width="64"
              height="32"
              rx="8"
              fill={palette.badgeFill}
              stroke={palette.ink}
              strokeOpacity="0.68"
              strokeWidth="1.2"
            />
            <text
              x="32"
              y="14.5"
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="800"
              fill={palette.badgeText}
              className="studio-digit"
            >
              {goalMode
                ? formatWaterVolume(activeGoalMl, hydration.unit, true)
                : `${goalPct}%`}
            </text>
            <text
              x="32"
              y="26"
              textAnchor="middle"
              fontSize="7.8"
              fontWeight="600"
              fill={palette.badgeSub}
              className="studio-digit"
            >
              {goalMode
                ? "Daily Goal"
                : `${metrics.completedBottles}/${metrics.goalBottles} btl`}
            </text>
          </g>

          {/* Draggable Meniscus Handle Tab on Right Edge */}
          {!filmMode && !arrangeMode && (
            <g transform={`translate(141, ${meniscusY})`}>
              <line
                x1="-20"
                y1="0"
                x2="0"
                y2="0"
                stroke={palette.halo}
                strokeWidth="3"
                strokeDasharray="3 2"
              />
              <line
                x1="-20"
                y1="0"
                x2="0"
                y2="0"
                stroke={theme.glow}
                strokeWidth="1.8"
                strokeDasharray="3 2"
              />
              <circle
                cx="8"
                cy="0"
                r="10"
                fill={palette.badgeFill}
                stroke={theme.glow}
                strokeWidth="2.1"
              />
              <path
                d="M 8 -4 L 5.2 -1.2 M 8 -4 L 10.8 -1.2 M 8 4 L 5.2 1.2 M 8 4 L 10.8 1.2"
                stroke={palette.badgeText}
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </g>
          )}
        </svg>

          {!goalMode && (
            <button
              type="button"
              disabled={filmMode}
              onClick={() => setGoalMode(true)}
              title={`${activeSpirit.name} (${effectiveVitality}) · Click to switch spirit`}
              className="-ml-4 mb-1 shrink-0 cursor-pointer transition-transform hover:scale-105 disabled:cursor-default"
            >
              <WatercolorChibiSprite
                spiritId={activeSpirit.id}
                vitality={effectiveVitality}
                evolutionStage={metrics.evolutionStage}
                progressPct={metrics.rawPct}
                atmosphereEnabled={hydration.spiritAtmosphereEnabled !== false}
                pose={spiritPose}
                size={spiritSpriteSize}
              />
            </button>
          )}
        </div>

        {/* Goal line marker inside vessel when sipping beyond 100% */}
        {!goalMode && trackCapMl > activeGoalMl && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 border-t border-dashed border-amber-200/75 text-right text-[8.5px] font-bold text-amber-100/85"
            style={{
              top: `${Math.round(((CHAMBER_BOTTOM_Y - (activeGoalMl / trackCapMl) * CHAMBER_HEIGHT) / 218) * 100)}%`,
            }}
          >
            100%
          </div>
        )}

        {/* Live Floating Scrub Indicator */}
        {(dragMl !== null || dragGoalMl !== null) && (
          <div className="studio-vessel-pill pointer-events-none absolute top-1 right-1 px-2 py-0.5 text-[10px] font-bold">
            {dragGoalMl !== null
              ? formatWaterVolume(dragGoalMl, hydration.unit)
              : `${formatWaterVolume(dragMl!, hydration.unit)}${
                  dragDelta !== 0
                    ? ` (${dragDelta > 0 ? "+" : ""}${dragDelta} ml)`
                    : ""
                }`}
          </div>
        )}
      </div>

      {/* Interactive Horizontal Watery Slider Bar (Increase or Decrease Directly) */}
      {!filmMode && !compactCard && (
        <div className="w-full px-0.5" data-no-widget-drag={arrangeMode ? undefined : "true"}>
          <WateryProgressBar
            hydration={hydration}
            metrics={metrics}
            shift={shift}
            compact
            onSetTodayMl={(targetMl, src) => onSetTodayMl(targetMl, src)}
          />
        </div>
      )}

      {/* Bottom Quick Sip Pills (Harmonized with Active Pomodoro Theme) */}
      {!filmMode && (
        <div className="flex w-full items-center justify-center gap-1">
          <button
            type="button"
            data-magnetic="3"
            onClick={() => onLogWater(150, "quick-sip")}
            aria-label="Log 150 ml sip"
            className={`studio-vessel-pill flex-1 px-1.5 py-1 text-[10px] font-semibold ${
              shift?.direction === "up" ? "kx-pulse-once" : ""
            }`}
          >
            +150
          </button>
          <button
            type="button"
            data-magnetic="3"
            onClick={() => onLogWater(250, "quick-sip")}
            aria-label="Log 250 ml glass"
            className="studio-vessel-pill flex-1 px-1.5 py-1 text-[10px] font-bold"
          >
            +250
          </button>
          <button
            type="button"
            data-magnetic="4"
            onClick={() => onLogWater(metrics.vesselMl, "quick-sip")}
            aria-label={`Log full ${metrics.vesselMl} ml vessel`}
            className="studio-vessel-pill flex-1 border-transparent bg-[var(--st-accent)] px-1.5 py-1 text-[10px] font-bold text-[var(--st-on-accent)] hover:brightness-105"
          >
            +{metrics.vesselMl >= 1000 ? "1L" : metrics.vesselMl}
          </button>
          {metrics.todayMl > 0 && (
            <button
              type="button"
              onClick={onUndo}
              aria-label="Undo last water log"
              title="Undo last sip"
              className="studio-vessel-pill kx-fitts-hit inline-flex h-7 w-7 shrink-0 items-center justify-center opacity-85 hover:opacity-100"
            >
              <ResetIcon className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      {/* Side-Placed, Draggable & Screen-Clamped Goal Inspector */}
      {!filmMode && (
        <FloatingSettingPopover
          open={goalMode}
          title="Hydration Target"
          onClose={() => setGoalMode(false)}
          anchorRef={containerRef}
          ignoreRefs={[goalBtnRef]}
          widthClassName="w-64"
          ariaLabel="Hydration target and vessel settings"
        >
          <div className="space-y-3 text-[11px]">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold opacity-80">Daily Goal</span>
                <span className="studio-digit font-bold">
                  {formatWaterVolume(metrics.goalMl, hydration.unit)}
                </span>
              </div>
              <input
                type="range"
                min={500}
                max={4500}
                step={100}
                aria-label="Daily water goal slider"
                value={Math.min(4500, Math.max(500, metrics.goalMl))}
                onChange={(e) =>
                  onUpdateSettings({ dailyGoalMl: Number(e.target.value) })
                }
                className="w-full accent-[var(--st-accent)]"
              />
              <div className="flex flex-wrap gap-1">
                {DAILY_GOAL_PRESETS_ML.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onUpdateSettings({ dailyGoalMl: g })}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      metrics.goalMl === g
                        ? "bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                        : "bg-[var(--st-chip-bg)] opacity-85 hover:opacity-100"
                    }`}
                  >
                    {(g / 1000).toFixed(1)}L
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1 border-t border-[var(--st-border)] pt-2">
              <span className="block font-semibold opacity-80">Vessel / Glass Size</span>
              <div className="grid grid-cols-4 gap-1">
                {BOTTLE_VESSEL_PRESETS_ML.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => onUpdateSettings({ vesselSizeMl: v })}
                    className={`rounded-lg px-1.5 py-1 text-[10px] font-semibold ${
                      metrics.vesselMl === v
                        ? "bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                        : "bg-[var(--st-chip-bg)] opacity-85 hover:opacity-100"
                    }`}
                  >
                    {v >= 1000 ? "1L" : `${v}ml`}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 border-t border-[var(--st-border)] pt-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold opacity-80">Sanctuary Spirits &amp; Trees</span>
                <span className="studio-digit text-[10px] opacity-70">
                  {metrics.unlockedSpiritIds.length}/8 ({metrics.totalGoalsCompleted} goals)
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {WATER_SPIRIT_CATALOG.map((item) => {
                  const unlocked = metrics.unlockedSpiritIds.includes(item.id);
                  const selected = metrics.activeSpirit.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        onSelectSpirit
                          ? onSelectSpirit(item.id)
                          : unlocked && onUpdateSettings({ activeSpiritId: item.id })
                      }
                      title={
                        unlocked
                          ? `${item.name} (${item.treeName})`
                          : `Complete ${item.unlockGoalsNeeded} goal day${item.unlockGoalsNeeded === 1 ? "" : "s"} to unlock ${item.name}`
                      }
                      className={`flex flex-col items-center rounded-lg border p-1 transition-all ${
                        selected
                          ? "border-[var(--st-accent)] bg-white/15 ring-1 ring-[var(--st-accent)]"
                          : "border-[var(--st-border)] opacity-80 hover:opacity-100"
                      }`}
                    >
                      <WatercolorChibiSprite
                        spiritId={item.id}
                        vitality={unlocked ? "hydrated" : "dehydrated"}
                        evolutionStage={metrics.evolutionStage}
                        size={30}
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

            <div className="flex items-center justify-between gap-1.5 border-t border-[var(--st-border)] pt-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ remindersEnabled: !hydration.remindersEnabled })
                }
                className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                  hydration.remindersEnabled
                    ? "bg-[var(--st-accent)]/25 text-[var(--st-ink)]"
                    : "bg-[var(--st-chip-bg)] opacity-65"
                }`}
              >
                Nudge: {hydration.remindersEnabled ? `${hydration.intervalMinutes}m` : "Off"}
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ unit: hydration.unit === "ml" ? "oz" : "ml" })
                }
                className="rounded-full bg-[var(--st-chip-bg)] px-2.5 py-1 text-[10px] font-semibold uppercase"
              >
                {hydration.unit}
              </button>
            </div>
          </div>
        </FloatingSettingPopover>
      )}
    </div>
  );
}
