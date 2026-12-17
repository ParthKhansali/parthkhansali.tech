"use client";

import React from "react";
import type { WaterSpiritId } from "@/types/studio";

interface SpiritScreenAtmosphereProps {
  spiritId: WaterSpiritId;
  progressPct: number;
  enabled: boolean;
  filmMode: boolean;
}

const RAIN_STREAKS = [
  { left: "6%", delay: "0s", dur: "1.7s", h: 36 },
  { left: "14%", delay: "0.6s", dur: "1.9s", h: 28 },
  { left: "23%", delay: "1.1s", dur: "1.6s", h: 34 },
  { left: "34%", delay: "0.3s", dur: "2.1s", h: 30 },
  { left: "48%", delay: "0.9s", dur: "1.8s", h: 38 },
  { left: "61%", delay: "0.2s", dur: "1.65s", h: 26 },
  { left: "73%", delay: "1.35s", dur: "1.95s", h: 34 },
  { left: "84%", delay: "0.5s", dur: "1.75s", h: 32 },
  { left: "92%", delay: "1.0s", dur: "1.85s", h: 28 },
];

const FLOAT_SPOTS = [
  { left: "7%", size: 12, delay: "0s", dur: "10s" },
  { left: "18%", size: 8, delay: "2.3s", dur: "12s" },
  { left: "31%", size: 14, delay: "4.6s", dur: "11s" },
  { left: "58%", size: 9, delay: "1.4s", dur: "12.5s" },
  { left: "72%", size: 13, delay: "3.9s", dur: "10.5s" },
  { left: "86%", size: 10, delay: "6.1s", dur: "11.5s" },
  { left: "94%", size: 7, delay: "2.8s", dur: "13s" },
];

/**
 * Whisper-light ambient elemental screen layer active on Plomodoro once the user's
 * hydration blooms (80%+ subtle dew, 100%+ full signature rain, mist, bubbles, embers, or petals).
 */
export function SpiritScreenAtmosphere({
  spiritId,
  progressPct,
  enabled,
  filmMode,
}: SpiritScreenAtmosphereProps) {
  const isKirin = spiritId === "mist-kirin";
  if (!enabled || filmMode || (!isKirin && progressPct < 80)) return null;
  const fullBloom = progressPct >= 100;
  const mistBloom = progressPct >= 80;

  // Wide ethereal mist sanctuary + silver rainfall for Mist Kirin, aesthetic sky rainfall + bubbles for Ocean Whale
  const hasRain = (isKirin && mistBloom) || spiritId === "ocean-whale";
  const hasMist = isKirin;
  const hasBubbles = spiritId === "shark-cat" || spiritId === "ocean-whale";
  const hasEmbers = spiritId === "ember-dragon";
  const hasFallingFlakes = spiritId === "bonsai-frog" || spiritId === "grove-serpent";
  const layerOpacity = fullBloom ? 1 : mistBloom ? 0.65 : 0.42;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[12] overflow-hidden"
      style={{ opacity: layerOpacity }}
    >
      {/* Vast rolling silver-cyan-jade mist banks enveloping Mist Kirin's side & horizon */}
      {hasMist && (
        <>
          <div
            className="wc-kirin-mist-orbit absolute -right-24 top-1/2 h-[72vh] w-[52vw] -translate-y-1/2 rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(ellipse at 72% 50%, rgba(224,242,254,0.34) 0%, rgba(165,243,252,0.18) 38%, rgba(153,246,228,0.08) 62%, transparent 82%)",
            }}
          />
          <div
            className="wc-kirin-mist-veil absolute -right-10 top-[18%] h-[48vh] w-[42vw] rounded-full blur-3xl"
            style={{
              animationDelay: "1.8s",
              background:
                "radial-gradient(ellipse at 76% 45%, rgba(255,255,255,0.28) 0%, rgba(186,230,253,0.14) 48%, transparent 82%)",
            }}
          />
          <div
            className="wc-mist-band absolute -left-16 bottom-0 h-44 w-[72vw] rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(224,242,254,0.28) 0%, rgba(186,230,253,0.1) 58%, transparent 100%)",
            }}
          />
          <div
            className="wc-mist-band absolute -right-16 -bottom-4 h-52 w-[68vw] rounded-full blur-3xl"
            style={{
              animationDelay: "3.2s",
              background:
                "radial-gradient(ellipse at center, rgba(240,249,255,0.28) 0%, rgba(125,211,252,0.11) 56%, transparent 100%)",
            }}
          />
        </>
      )}

      {/* Hair-thin tapered aesthetic rain streaks + soft morning dew sheen */}
      {hasRain &&
        (fullBloom ? RAIN_STREAKS : RAIN_STREAKS.slice(0, 4)).map((r, i) => (
          <span
            key={`sr-${i}`}
            className="wc-screen-rain-streak absolute top-0 block w-[1px] rounded-full"
            style={{
              left: r.left,
              height: `${r.h}px`,
              animationDelay: r.delay,
              animationDuration: r.dur,
              background:
                "linear-gradient(to bottom, transparent 0%, rgba(186,230,253,0.38) 65%, rgba(255,255,255,0.8) 100%)",
            }}
          />
        ))}

      {/* Clean translucent soap/ocean bubbles */}
      {hasBubbles &&
        (fullBloom ? FLOAT_SPOTS : FLOAT_SPOTS.slice(0, 4)).map((b, i) => (
          <span
            key={`sb-${i}`}
            className="wc-screen-rise-item absolute bottom-0 block rounded-full"
            style={{
              left: b.left,
              width: `${b.size}px`,
              height: `${b.size}px`,
              animationDelay: b.delay,
              animationDuration: b.dur,
              border: "1px solid rgba(255,255,255,0.52)",
              background:
                "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.45), rgba(186,230,253,0.08) 65%, transparent 100%)",
            }}
          />
        ))}

      {/* Warm hearth embers & fire ash */}
      {hasEmbers &&
        (fullBloom ? FLOAT_SPOTS : FLOAT_SPOTS.slice(0, 4)).map((e, i) => (
          <span
            key={`se-${i}`}
            className="wc-screen-rise-item absolute bottom-0 block rotate-45"
            style={{
              left: e.left,
              width: `${Math.max(4, Math.round(e.size * 0.45))}px`,
              height: `${Math.max(4, Math.round(e.size * 0.45))}px`,
              animationDelay: e.delay,
              animationDuration: `${7 + i}s`,
              background: i % 2 === 0 ? "#fb923c" : "#fde68a",
              boxShadow: "0 0 8px rgba(251, 146, 60, 0.65)",
            }}
          />
        ))}

      {/* Falling Sakura Petals (Bonsai Frog) & Emerald Leaves (Grove Serpent) */}
      {hasFallingFlakes &&
        (fullBloom ? FLOAT_SPOTS : FLOAT_SPOTS.slice(0, 4)).map((p, i) => (
          <span
            key={`sf-${i}`}
            className="wc-screen-fall-item absolute top-0 block rounded-[60%_20%_60%_20%]"
            style={{
              left: p.left,
              width: `${Math.max(6, Math.round(p.size * 0.72))}px`,
              height: `${Math.max(5, Math.round(p.size * 0.52))}px`,
              animationDelay: p.delay,
              animationDuration: p.dur,
              background: spiritId === "bonsai-frog" ? "rgba(249,168,212,0.78)" : "rgba(134,239,172,0.72)",
            }}
          />
        ))}

      {/* Dew / Firefly / Starlight edge glints (for Oak Dryad, Star Bunny, and subtle dew across all blooms) */}
      {(spiritId === "oak-dryad" || spiritId === "star-bunny" || fullBloom) &&
        FLOAT_SPOTS.slice(0, fullBloom ? 6 : 3).map((g, i) => (
          <span
            key={`sg-${i}`}
            className="wc-fx-twinkle absolute rounded-full"
            style={{
              left: g.left,
              top: `${16 + ((i * 19) % 68)}%`,
              width: "5px",
              height: "5px",
              animationDelay: g.delay,
              background:
                spiritId === "oak-dryad"
                  ? "#fbbf24"
                  : spiritId === "star-bunny"
                  ? "#e9d5ff"
                  : "#e0f2fe",
              boxShadow:
                spiritId === "oak-dryad"
                  ? "0 0 10px rgba(251,191,36,0.75)"
                  : spiritId === "star-bunny"
                  ? "0 0 10px rgba(221,214,254,0.8)"
                  : "0 0 8px rgba(186,230,253,0.7)",
            }}
          />
        ))}
    </div>
  );
}
