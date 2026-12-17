/* eslint-disable @next/next/no-img-element */
"use client";

import React from "react";
import { WATER_SPIRIT_MAP } from "@/lib/studio/hydration";
import type {
  CosmeticThemeId,
  HydrationVitality,
  WaterSpiritId,
} from "@/types/studio";

export interface WatercolorChibiProps {
  spiritId: WaterSpiritId;
  vitality?: HydrationVitality;
  evolutionStage?: 1 | 2 | 3;
  progressPct?: number;
  atmosphereEnabled?: boolean;
  scaleByStage?: boolean;
  size?: number;
  facing?: "left" | "right";
  pose?: "idle" | "sleep" | "celebrate" | "walk";
  /** Retained for caller backwards compatibility; never renders an extra background tree. */
  showTree?: boolean;
  locked?: boolean;
  className?: string;
  label?: string;
}

function assetUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
  return path.startsWith("/") ? `${base}${path}` : path;
}

export function getSpiritSpriteSrc(
  spiritId: WaterSpiritId,
  variant: "happy" | "parched" | "avatar",
  stage: 1 | 2 | 3 = 3
): string {
  if (variant === "happy") {
    if (stage === 1) return assetUrl(`/spirits/${spiritId}/stage1.png`);
    if (stage === 2) return assetUrl(`/spirits/${spiritId}/stage2.png`);
  }
  return assetUrl(`/spirits/${spiritId}/${variant}.png`);
}

export function getAvatarFrameSrc(frameId: WaterSpiritId): string {
  return assetUrl(`/frames/${frameId}.png`);
}

export function getProfileBannerSrc(bannerId: WaterSpiritId): string {
  return assetUrl(`/banners/${bannerId}.jpg`);
}

function getVitalityMotionStyle(vitality: HydrationVitality) {
  if (vitality === "dehydrated") {
    return {
      transform: "scale(0.86) translateY(5px)",
      filter: "saturate(0.82) brightness(0.95)",
    };
  }
  if (vitality === "thirsty") {
    return {
      transform: "scale(0.94) translateY(2px)",
      filter: "saturate(0.9)",
    };
  }
  if (vitality === "blooming") {
    return {
      transform: "scale(1.06) translateY(-2px)",
      filter:
        "saturate(1.08) drop-shadow(0 6px 14px rgba(108, 184, 204, 0.36))",
    };
  }
  return {
    transform: "scale(1)",
    filter: "saturate(1)",
  };
}

function SpiritAtmosphereOverlay({
  spiritId,
  intense,
  size,
}: {
  spiritId: WaterSpiritId;
  intense: boolean;
  size: number;
}) {
  if (size < 36) return null;

  // Mist Kirin: soft layered silver mist clouds + whisper-fine tapered aesthetic rainfall & dew shimmer
  if (spiritId === "mist-kirin") {
    const streaks = intense
      ? [
          { x1: 11, y1: -4, x2: 7, y2: 11, d: "0s" },
          { x1: 22, y1: -10, x2: 17, y2: 6, d: "0.38s" },
          { x1: 35, y1: -6, x2: 31, y2: 9, d: "0.74s" },
          { x1: 47, y1: -12, x2: 43, y2: 4, d: "0.22s" },
          { x1: 58, y1: -3, x2: 53, y2: 12, d: "0.95s" },
          { x1: 16, y1: 10, x2: 12, y2: 24, d: "1.12s" },
          { x1: 52, y1: 8, x2: 48, y2: 23, d: "0.55s" },
        ]
      : [
          { x1: 15, y1: -4, x2: 11, y2: 10, d: "0.1s" },
          { x1: 38, y1: -8, x2: 34, y2: 6, d: "0.62s" },
          { x1: 53, y1: -2, x2: 49, y2: 12, d: "1.05s" },
        ];
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-14%] z-20 h-[128%] w-[128%] overflow-visible"
      >
        <defs>
          <linearGradient id="wc-rain-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0" />
            <stop offset="70%" stopColor="#bae6fd" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.92" />
          </linearGradient>
          <radialGradient id="wc-mist-puff" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.52" />
            <stop offset="65%" stopColor="#bae6fd" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse
          cx="28"
          cy="56"
          rx="23"
          ry="7"
          fill="url(#wc-mist-puff)"
          className="wc-mist-band"
        />
        <ellipse
          cx="40"
          cy="51"
          rx="18"
          ry="5.5"
          fill="url(#wc-mist-puff)"
          className="wc-mist-band"
          style={{ animationDelay: "2.4s" }}
        />
        {streaks.map((r, i) => (
          <line
            key={i}
            x1={r.x1}
            y1={r.y1}
            x2={r.x2}
            y2={r.y2}
            stroke="url(#wc-rain-grad)"
            strokeWidth={intense ? "0.75" : "0.6"}
            strokeLinecap="round"
            className="wc-rain-streak"
            style={{ animationDelay: r.d }}
          />
        ))}
      </svg>
    );
  }

  // Shark Cat: clean, airy hollow soap/water bubbles with delicate glass sheen
  if (spiritId === "shark-cat") {
    const bubbles = intense
      ? [
          { cx: 10, cy: 50, r: 3.1, d: "0s" },
          { cx: 54, cy: 46, r: 3.5, d: "0.75s" },
          { cx: 18, cy: 55, r: 2.1, d: "1.45s" },
          { cx: 48, cy: 53, r: 2.4, d: "2.25s" },
          { cx: 7, cy: 38, r: 1.7, d: "2.8s" },
        ]
      : [
          { cx: 12, cy: 50, r: 2.7, d: "0.2s" },
          { cx: 52, cy: 47, r: 3.0, d: "1.35s" },
          { cx: 46, cy: 54, r: 1.9, d: "2.45s" },
        ];
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-12%] z-20 h-[124%] w-[124%] overflow-visible"
      >
        {bubbles.map((b, i) => (
          <g key={i} className="wc-bubble-float" style={{ animationDelay: b.d }}>
            <circle
              cx={b.cx}
              cy={b.cy}
              r={b.r}
              fill="rgba(224, 242, 254, 0.14)"
              stroke="rgba(255, 255, 255, 0.82)"
              strokeWidth="0.72"
            />
            <circle
              cx={b.cx - b.r * 0.34}
              cy={b.cy - b.r * 0.34}
              r={Math.max(0.45, b.r * 0.22)}
              fill="#ffffff"
              fillOpacity="0.95"
            />
          </g>
        ))}
      </svg>
    );
  }

  // Ocean Whale: clean ocean bubbles floating up + aesthetic fine cerulean rainfall & dew gleam
  if (spiritId === "ocean-whale") {
    const bubbles = intense
      ? [
          { cx: 11, cy: 49, r: 2.9, d: "0.1s" },
          { cx: 54, cy: 45, r: 3.3, d: "0.95s" },
          { cx: 19, cy: 54, r: 1.9, d: "1.8s" },
          { cx: 49, cy: 53, r: 2.3, d: "2.5s" },
        ]
      : [
          { cx: 13, cy: 49, r: 2.6, d: "0.2s" },
          { cx: 52, cy: 46, r: 2.9, d: "1.5s" },
        ];
    const rainDrops = intense
      ? [
          { x1: 18, y1: -6, x2: 14, y2: 8, d: "0s" },
          { x1: 34, y1: -10, x2: 30, y2: 5, d: "0.45s" },
          { x1: 49, y1: -5, x2: 45, y2: 9, d: "0.85s" },
          { x1: 27, y1: 6, x2: 23, y2: 19, d: "1.15s" },
        ]
      : [
          { x1: 22, y1: -6, x2: 18, y2: 8, d: "0.2s" },
          { x1: 45, y1: -8, x2: 41, y2: 6, d: "0.8s" },
        ];
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-12%] z-20 h-[124%] w-[124%] overflow-visible"
      >
        <defs>
          <linearGradient id="wc-whale-rain" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0" />
            <stop offset="70%" stopColor="#bae6fd" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        {rainDrops.map((r, i) => (
          <line
            key={`r-${i}`}
            x1={r.x1}
            y1={r.y1}
            x2={r.x2}
            y2={r.y2}
            stroke="url(#wc-whale-rain)"
            strokeWidth="0.7"
            strokeLinecap="round"
            className="wc-rain-streak"
            style={{ animationDelay: r.d }}
          />
        ))}
        {bubbles.map((b, i) => (
          <g key={`b-${i}`} className="wc-bubble-float" style={{ animationDelay: b.d }}>
            <circle
              cx={b.cx}
              cy={b.cy}
              r={b.r}
              fill="rgba(186, 230, 253, 0.16)"
              stroke="rgba(255, 255, 255, 0.85)"
              strokeWidth="0.72"
            />
            <circle
              cx={b.cx - b.r * 0.34}
              cy={b.cy - b.r * 0.34}
              r={Math.max(0.45, b.r * 0.22)}
              fill="#ffffff"
              fillOpacity="0.95"
            />
          </g>
        ))}
      </svg>
    );
  }

  // Tide-Ember Hatchling: warm hearth embers & glowing fire ash spiraling gently upward
  if (spiritId === "ember-dragon") {
    const embers = intense
      ? [
          { x: 12, y: 50, r: 2.0, ash: false, d: "0s" },
          { x: 52, y: 46, r: 2.3, ash: false, d: "0.55s" },
          { x: 20, y: 54, r: 1.5, ash: true, d: "1.15s" },
          { x: 45, y: 52, r: 1.7, ash: false, d: "1.75s" },
          { x: 31, y: 56, r: 1.4, ash: true, d: "2.25s" },
          { x: 56, y: 38, r: 1.6, ash: true, d: "0.85s" },
        ]
      : [
          { x: 13, y: 50, r: 1.8, ash: false, d: "0.15s" },
          { x: 51, y: 48, r: 1.9, ash: true, d: "1.05s" },
          { x: 42, y: 54, r: 1.5, ash: false, d: "1.85s" },
        ];
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-12%] z-20 h-[124%] w-[124%] overflow-visible"
      >
        {embers.map((e, i) => (
          <g key={i} className="wc-ember-float" style={{ animationDelay: e.d }}>
            {!e.ash && (
              <circle
                cx={e.x}
                cy={e.y}
                r={e.r * 2.2}
                fill="#fb923c"
                fillOpacity="0.28"
              />
            )}
            <path
              d={`M ${e.x} ${e.y - e.r} L ${e.x + e.r * 0.85} ${e.y} L ${e.x} ${e.y + e.r} L ${e.x - e.r * 0.85} ${e.y} Z`}
              fill={e.ash ? "#fde68a" : "#fb923c"}
              fillOpacity={e.ash ? "0.8" : "0.95"}
            />
          </g>
        ))}
      </svg>
    );
  }

  // Bonsai Frog (Sakura petals) & Grove Serpent (Forest leaves)
  if (spiritId === "bonsai-frog" || spiritId === "grove-serpent") {
    const isSakura = spiritId === "bonsai-frog";
    const fill = isSakura ? "#f9a8d4" : "#86efac";
    const spots = [
      { cx: 12, cy: 10, d: "0s" },
      { cx: 48, cy: 8, d: "0.9s" },
      ...(intense ? [{ cx: 28, cy: 6, d: "1.7s" }, { cx: 56, cy: 18, d: "2.4s" }] : []),
    ];
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-10%] z-20 h-[120%] w-[120%] overflow-visible"
      >
        {spots.map((p, i) => (
          <path
            key={i}
            d={`M ${p.cx} ${p.cy} Q ${p.cx + 4} ${p.cy - 2} ${p.cx + 5} ${p.cy + 3} Q ${p.cx + 1} ${p.cy + 5} ${p.cx} ${p.cy} Z`}
            fill={fill}
            fillOpacity={intense ? "0.92" : "0.7"}
            className="wc-fx-down"
            style={{ animationDelay: p.d }}
          />
        ))}
      </svg>
    );
  }

  // Oak Dryad (warm golden fireflies) & Star Bunny (twinkling starlight dust)
  const twinkleColor = spiritId === "oak-dryad" ? "#fbbf24" : "#ddd6fe";
  const stars = [
    { x: 10, y: 14, d: "0s" },
    { x: 54, y: 12, d: "0.7s" },
    ...(intense ? [{ x: 16, y: 44, d: "1.3s" }, { x: 52, y: 42, d: "1.9s" }] : []),
  ];
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className="pointer-events-none absolute inset-[-10%] z-20 h-[120%] w-[120%] overflow-visible"
    >
      {stars.map((s, i) => (
        <path
          key={i}
          d={`M ${s.x} ${s.y - 4} Q ${s.x + 1} ${s.y} ${s.x + 4} ${s.y} Q ${s.x + 1} ${s.y} ${s.x} ${s.y + 4} Q ${s.x - 1} ${s.y} ${s.x - 4} ${s.y} Q ${s.x - 1} ${s.y} ${s.x} ${s.y - 4} Z`}
          fill={twinkleColor}
          fillOpacity={intense ? "0.95" : "0.7"}
          className="wc-fx-twinkle"
          style={{ animationDelay: s.d }}
        />
      ))}
    </svg>
  );
}

/**
 * Genuine hand-painted sepia-ink and watercolor chibi spirit sprite.
 * Selects true Child (Stage 1), Adolescent (Stage 2), or Grand Final (Stage 3)
 * illustrations and renders signature per-spirit elemental atmosphere at hydration milestones.
 */
export function WatercolorChibiSprite({
  spiritId,
  vitality = "hydrated",
  evolutionStage = 1,
  progressPct = 50,
  atmosphereEnabled = true,
  scaleByStage = true,
  size = 96,
  facing = "right",
  pose = "idle",
  showTree = false,
  locked = false,
  className = "",
  label,
}: WatercolorChibiProps) {
  void showTree;

  const isDehydrated = vitality === "dehydrated";
  const isBlooming = vitality === "blooming" || progressPct >= 100;
  const useParchedArt = !locked && (isDehydrated || pose === "sleep");
  const activeStage: 1 | 2 | 3 = locked ? 1 : evolutionStage;
  const motionStyle = getVitalityMotionStyle(vitality);
  const stageScale = !scaleByStage || locked ? 1 : activeStage === 1 ? 0.82 : activeStage === 2 ? 0.92 : 1.02;
  const flipScale = facing === "left" ? "scaleX(-1)" : undefined;
  const src = getSpiritSpriteSrc(spiritId, useParchedArt ? "parched" : "happy", activeStage);
  const spec = WATER_SPIRIT_MAP[spiritId];
  const showWeather =
    atmosphereEnabled &&
    !locked &&
    !isDehydrated &&
    (isBlooming || activeStage >= 2 || progressPct >= 65);

  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      className={`relative inline-flex shrink-0 items-center justify-center select-none transition-all duration-500 ${
        isBlooming || pose === "celebrate"
          ? "wc-bloom-float"
          : isDehydrated
          ? "wc-dehydrate-shrink"
          : ""
      } ${pose === "walk" ? "wc-hop-step" : ""} ${className}`}
      style={{
        width: size,
        height: size,
        opacity: locked ? 0.48 : 1,
      }}
    >
      {showWeather && (
        <SpiritAtmosphereOverlay
          spiritId={spiritId}
          intense={isBlooming}
          size={size}
        />
      )}

      <img
        src={src}
        alt={label ?? `${spiritId} watercolor spirit`}
        draggable={false}
        decoding="async"
        className="relative z-10 h-full w-full object-contain pointer-events-none select-none"
        style={{
          ...motionStyle,
          transform: `${flipScale ? `${flipScale} ` : ""}scale(${stageScale}) ${motionStyle.transform}`,
          filter: locked
            ? "grayscale(0.75) contrast(0.92)"
            : isBlooming
            ? `${motionStyle.filter} drop-shadow(0 4px 10px ${spec?.accentHex ?? "#6cb8cc"}44)`
            : motionStyle.filter,
          transition:
            "transform 460ms cubic-bezier(0.22, 1, 0.36, 1), filter 460ms ease",
        }}
      />
    </div>
  );
}

/**
 * Circular avatar pairing a user's Google avatar (or Spirit portrait fallback)
 * inside a transparent watercolor wreath / mascot ring frame.
 */
export function FramedSpiritAvatar({
  photoUrl,
  fallbackSpiritId = "oak-dryad",
  frameId = "none",
  displayName,
  size = 56,
  className = "",
}: {
  photoUrl?: string | null;
  fallbackSpiritId?: WaterSpiritId;
  frameId?: CosmeticThemeId;
  displayName?: string | null;
  size?: number;
  className?: string;
}) {
  const hasFrame = frameId !== "none";
  const avatarSrc = photoUrl || getSpiritSpriteSrc(fallbackSpiritId, "avatar");
  const initial = (displayName || "P").slice(0, 1).toUpperCase();

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <div
        className={`overflow-hidden rounded-full border border-[var(--st-border)] bg-[#f7f2e8] flex items-center justify-center ${
          hasFrame ? "absolute inset-[13.5%]" : "h-full w-full"
        }`}
      >
        {avatarSrc ? (
          <img
            src={avatarSrc}
            alt={displayName || "Profile avatar"}
            referrerPolicy="no-referrer"
            draggable={false}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-sm font-bold text-[#38251d]">{initial}</span>
        )}
      </div>

      {hasFrame && (
        <img
          src={getAvatarFrameSrc(frameId)}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none relative z-10 h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.28)]"
        />
      )}
    </div>
  );
}
