"use client";

import { useMemo } from "react";
import { CompanionScene } from "@/components/studio/companions/CompanionScene";
import type {
  CompanionId,
  CompanionState,
  HydrationVitality,
  TimerVisualStyle,
} from "@/types/studio";

interface CompanionCircularRingProps {
  /** 1.0 = full circle remaining, 0.0 = finished */
  progress: number;
  visualStyle: TimerVisualStyle;
  companionId: CompanionId;
  companionState: CompanionState;
  customCompanionUrl?: string | null;
  hydrationVitality?: HydrationVitality;
  evolutionStage?: 1 | 2 | 3;
  isCountUp: boolean;
  sizePx: number;
  children: React.ReactNode;
}

export function CompanionCircularRing({
  progress,
  visualStyle,
  companionId,
  companionState,
  customCompanionUrl,
  hydrationVitality,
  evolutionStage,
  isCountUp,
  sizePx,
  children,
}: CompanionCircularRingProps) {
  const viewSize = 360;
  const center = viewSize / 2;
  const radius = 154;
  const circumference = 2 * Math.PI * radius;

  const clamped = Math.max(0, Math.min(1, progress));
  const strokeDashoffset = circumference * (1 - clamped);

  const tipAngleDeg = isCountUp
    ? -90 + clamped * 360
    : -90 + (1 - clamped) * 360;
  const tipAngleRad = (tipAngleDeg * Math.PI) / 180;
  const tipX = center + radius * Math.cos(tipAngleRad);
  const tipY = center + radius * Math.sin(tipAngleRad);

  const dialTicks = useMemo(() => {
    return Array.from({ length: 60 }, (_, i) => {
      const deg = -90 + i * 6;
      const rad = (deg * Math.PI) / 180;
      const isMajor = i % 5 === 0;
      const r1 = radius - (isMajor ? 14 : 9);
      const r2 = radius - 4;
      return {
        i,
        isMajor,
        x1: center + r1 * Math.cos(rad),
        y1: center + r1 * Math.sin(rad),
        x2: center + r2 * Math.cos(rad),
        y2: center + r2 * Math.sin(rad),
      };
    });
  }, [center, radius]);

  const showCompanionAtTip = visualStyle === "companion-ring";
  const ringStrokeColor = "var(--st-accent, #ffffff)";
  const facing = Math.sin(tipAngleRad) <= 0 ? "right" : "left";

  return (
    <div
      className="relative flex aspect-square max-w-full items-center justify-center select-none"
      style={{ width: sizePx }}
    >
      <svg
        viewBox={`0 0 ${viewSize} ${viewSize}`}
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        {visualStyle === "precision-arc" && (
          <g opacity="0.28">
            {dialTicks.map((t) => (
              <line
                key={t.i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke="var(--st-ink)"
                strokeWidth={t.isMajor ? 1.7 : 1}
                strokeLinecap="round"
              />
            ))}
          </g>
        )}

        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--st-ring-track)"
          strokeWidth={visualStyle === "horizon-minimal" ? 2.5 : 4.5}
        />

        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={ringStrokeColor}
          strokeWidth={visualStyle === "horizon-minimal" ? 3.5 : 5.5}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform={
            isCountUp
              ? `rotate(-90 ${center} ${center})`
              : `translate(${viewSize}, 0) scale(-1, 1) rotate(-90 ${center} ${center})`
          }
        />

        {visualStyle === "precision-arc" && clamped > 0.005 && (
          <circle
            cx={tipX}
            cy={tipY}
            r="5"
            fill="var(--st-ink)"
            stroke={ringStrokeColor}
            strokeWidth="2.5"
          />
        )}
      </svg>

      {showCompanionAtTip && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute"
          style={{
            left: `${(tipX / viewSize) * 100}%`,
            top: `${(tipY / viewSize) * 100}%`,
            transform: "translate(-50%, -50%)",
          }}
        >
          <CompanionScene
            companionId={companionId}
            state={companionState}
            size={Math.min(46, Math.round(sizePx * 0.2))}
            customUrl={customCompanionUrl}
            facing={facing}
            spritePose={clamped > 0 && companionState === "focus" ? "walk" : undefined}
            hydrationVitality={hydrationVitality}
            evolutionStage={evolutionStage}
          />
        </div>
      )}

      <div
        className={`pointer-events-auto absolute flex flex-col items-center justify-center text-center ${sizePx < 192 ? "inset-0" : "inset-7"}`}
      >
        {children}
      </div>
    </div>
  );
}
