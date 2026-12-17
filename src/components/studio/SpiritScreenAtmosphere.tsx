"use client";

import React, { useEffect, useRef, useState } from "react";
import type { WaterSpiritId } from "@/types/studio";

interface SpiritScreenAtmosphereProps {
  spiritId: WaterSpiritId;
  evolutionStage: 1 | 2 | 3;
  progressPct: number;
  enabled: boolean;
  filmMode: boolean;
}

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
 * Ambient elemental screen layer for Plomodoro:
 * - Normally keeps the screen calm and distraction-free (quiet bubbles, embers, petals, or fireflies at 80%+).
 * - Triggers a sweeping mist wave across the screen only during moments of transition
 *   (when your spirit evolves Stage I -> II -> III, hits 100% goal bloom, or summons Mist Kirin).
 */
export function SpiritScreenAtmosphere({
  spiritId,
  evolutionStage,
  progressPct,
  enabled,
  filmMode,
}: SpiritScreenAtmosphereProps) {
  const [mistSurgeKey, setMistSurgeKey] = useState(0);
  const prevSpiritRef = useRef(spiritId);
  const prevStageRef = useRef(evolutionStage);
  const prevBloomRef = useRef(progressPct >= 100);

  useEffect(() => {
    const isBloomNow = progressPct >= 100;
    const evolvedUp = evolutionStage > prevStageRef.current;
    const bloomedNow = isBloomNow && !prevBloomRef.current;
    const summonedKirin = spiritId === "mist-kirin" && prevSpiritRef.current !== "mist-kirin";

    prevSpiritRef.current = spiritId;
    prevStageRef.current = evolutionStage;
    prevBloomRef.current = isBloomNow;

    if (!enabled || filmMode) return;
    if (!(evolvedUp || (spiritId === "mist-kirin" && bloomedNow) || summonedKirin)) return;

    const startTimer = window.setTimeout(() => {
      setMistSurgeKey((k) => k + 1);
    }, 10);
    const clearTimer = window.setTimeout(() => {
      setMistSurgeKey(0);
    }, 3350);

    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(clearTimer);
    };
  }, [spiritId, evolutionStage, progressPct, enabled, filmMode]);

  const showTransitionMist = mistSurgeKey > 0;
  const fullBloom = progressPct >= 100;
  const showAmbientBloom = enabled && !filmMode && progressPct >= 80 && spiritId !== "mist-kirin";

  if (!enabled || filmMode || (!showTransitionMist && !showAmbientBloom)) return null;

  const hasBubbles = showAmbientBloom && (spiritId === "shark-cat" || spiritId === "ocean-whale");
  const hasEmbers = showAmbientBloom && spiritId === "ember-dragon";
  const hasFallingFlakes = showAmbientBloom && (spiritId === "bonsai-frog" || spiritId === "grove-serpent");

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[12] overflow-hidden"
    >
      {/* Transient screen-wide mist sweep ONLY during evolution / goal bloom / summon */}
      {showTransitionMist && (
        <div
          key={mistSurgeKey}
          className="wc-mist-surge pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div
            className="wc-mist-surge-sweep absolute -right-[25vw] top-[10vh] h-[72vh] w-[85vw] rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(224,242,254,0.44) 0%, rgba(165,243,252,0.24) 44%, rgba(153,246,228,0.1) 70%, transparent 90%)",
            }}
          />
          <div
            className="wc-mist-surge-horizon absolute -inset-x-24 -bottom-16 h-[48vh] rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(240,249,255,0.4) 0%, rgba(186,230,253,0.18) 54%, transparent 86%)",
            }}
          />
        </div>
      )}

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
