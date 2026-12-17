"use client";

import { useEffect, useId, useRef, useState } from "react";
import { WatercolorChibiSprite } from "@/components/studio/WatercolorChibiArt";
import { WateryProgressBar } from "@/components/studio/WateryProgressBar";
import {
  formatWaterVolume,
  type HydrationMetrics,
} from "@/lib/studio/hydration";
import type { CompanionId, HydrationShiftEvent, HydrationState } from "@/types/studio";

interface HydrationNudgeOverlayProps {
  open: boolean;
  reason: "break-window" | "focus-cap";
  focusMinutesSinceSip: number;
  hydration: HydrationState;
  metrics: HydrationMetrics;
  hydrationShift?: HydrationShiftEvent | null;
  companionId: CompanionId;
  customCompanionUrl: string | null;
  onLogSip: (amountMl: number) => void;
  onSetWaterTodayMl?: (targetMl: number) => void;
  onSnooze: (minutes: number) => void;
  onAcknowledgeAlreadyDrank: () => void;
  onDismiss?: () => void;
}

function SipDropletArt({ count }: { count: 1 | 2 | 3 | 4 }) {
  return (
    <svg
      viewBox="0 0 36 28"
      className="h-5 w-7 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      {count === 1 && (
        <path
          d="M 18 4 C 18 4 12 12 12 16.5 a 6 6 0 0 0 12 0 C 24 12 18 4 18 4 Z"
          fill="currentColor"
          fillOpacity="0.22"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      )}
      {count === 2 && (
        <>
          <path
            d="M 13 6 C 13 6 8.5 12.5 8.5 16 a 4.5 4.5 0 0 0 9 0 C 17.5 12.5 13 6 13 6 Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M 24 9 C 24 9 19.5 15 19.5 18.2 a 4.5 4.5 0 0 0 9 0 C 28.5 15 24 9 24 9 Z"
            fill="currentColor"
            fillOpacity="0.28"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </>
      )}
      {count === 3 && (
        <>
          <path
            d="M 10 8 C 10 8 6.5 13.5 6.5 16.2 a 3.5 3.5 0 0 0 7 0 C 13.5 13.5 10 8 10 8 Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M 18 4 C 18 4 14 10.5 14 14 a 4 4 0 0 0 8 0 C 22 10.5 18 4 18 4 Z"
            fill="currentColor"
            fillOpacity="0.34"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M 26 9 C 26 9 22.5 14.5 22.5 17.2 a 3.5 3.5 0 0 0 7 0 C 29.5 14.5 26 9 26 9 Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </>
      )}
      {count === 4 && (
        <>
          <rect
            x="10"
            y="7"
            width="16"
            height="17"
            rx="3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <rect x="11.5" y="12" width="13" height="10.5" rx="2" fill="currentColor" fillOpacity="0.3" />
          <line x1="14" y1="4.5" x2="22" y2="4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/**
 * Frosted-paper break check-in card powered by your active Pomodoro theme over
 * your softly blurred wallpaper, starring your chosen Watercolor Spirit.
 */
export function HydrationNudgeOverlay(props: HydrationNudgeOverlayProps) {
  if (!props.open) return null;
  return <HydrationNudgeDialog {...props} />;
}

function HydrationNudgeDialog({
  reason,
  focusMinutesSinceSip,
  hydration,
  metrics,
  hydrationShift,
  companionId,
  customCompanionUrl,
  onLogSip,
  onSetWaterTodayMl,
  onSnooze,
  onAcknowledgeAlreadyDrank,
  onDismiss,
}: HydrationNudgeOverlayProps) {
  const headingId = useId();
  void companionId;
  void customCompanionUrl;

  const [loggedMlInPrompt, setLoggedMlInPrompt] = useState(0);
  const [pulseChoiceTitle, setPulseChoiceTitle] = useState<string | null>(null);
  const [autoTuckPaused, setAutoTuckPaused] = useState(false);
  const [startedBelowGoal] = useState(() => metrics.todayMl < metrics.goalMl);
  const autoTuckTimerRef = useRef<number | null>(null);
  const celebratingGoal =
    loggedMlInPrompt > 0 && startedBelowGoal && metrics.todayMl >= metrics.goalMl;

  useEffect(() => {
    if (autoTuckPaused || loggedMlInPrompt <= 0) return;

    const hitGoalDuringPrompt = startedBelowGoal && metrics.todayMl >= metrics.goalMl;

    if (autoTuckTimerRef.current) {
      window.clearTimeout(autoTuckTimerRef.current);
    }
    const delayMs = hitGoalDuringPrompt ? 2600 : 1200;
    autoTuckTimerRef.current = window.setTimeout(() => {
      (onDismiss ?? onAcknowledgeAlreadyDrank)();
    }, delayMs);

    return () => {
      if (autoTuckTimerRef.current) {
        window.clearTimeout(autoTuckTimerRef.current);
        autoTuckTimerRef.current = null;
      }
    };
  }, [
    loggedMlInPrompt,
    autoTuckPaused,
    startedBelowGoal,
    metrics.todayMl,
    metrics.goalMl,
    onDismiss,
    onAcknowledgeAlreadyDrank,
  ]);

  const spirit = metrics.activeSpirit;
  const isBreak = reason === "break-window";
  // Before sipping inside this break check-in, show a sleepy/thirsty expression;
  // immediately switch to happy/celebrate once water is logged.
  const waitingForFirstSip = loggedMlInPrompt <= 0 && !celebratingGoal && metrics.todayMl < metrics.goalMl;
  const liveVitality =
    hydrationShift?.direction === "down"
      ? "dehydrated"
      : celebratingGoal || metrics.todayMl >= metrics.goalMl
      ? "blooming"
      : waitingForFirstSip
      ? "dehydrated"
      : "hydrated";

  const sharkCatUnlocked = metrics.unlockedSpiritIds.includes("shark-cat");

  const fullVesselLabel =
    hydration.vesselStyle === "plant"
      ? "Water Plant"
      : hydration.vesselStyle === "teacup"
      ? "Full Cup"
      : hydration.vesselStyle === "bowl"
      ? "Fill Bowl"
      : hydration.vesselStyle === "flask"
      ? "Full Flask"
      : "Full Glass";

  const threeSipMl = metrics.vesselMl === 250 ? 210 : 250;

  const sipChoices = [
    { ml: 75, title: "1 Sip", count: 1 as const, recommended: false },
    { ml: 150, title: "2 Sips", count: 2 as const, recommended: false },
    { ml: threeSipMl, title: "3 Sips", count: 3 as const, recommended: true },
    { ml: metrics.vesselMl, title: fullVesselLabel, count: 4 as const, recommended: false },
  ];

  const remainingText =
    metrics.remainingMl > 0
      ? `${formatWaterVolume(metrics.remainingMl, hydration.unit, true)} left for today`
      : celebratingGoal
      ? "Goal Completed! Yay!"
      : `${metrics.rawPct}% hydrated today`;

  const handlePromptSip = (ml: number, title: string) => {
    setLoggedMlInPrompt((prev) => prev + ml);
    setPulseChoiceTitle(title);
    onLogSip(ml);
  };

  const handlePromptSetMl = (targetMl: number) => {
    const delta = targetMl - metrics.todayMl;
    if (delta > 0) {
      setLoggedMlInPrompt((prev) => prev + delta);
    } else if (delta < 0) {
      setAutoTuckPaused(true);
    }
    onSetWaterTodayMl?.(targetMl);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      style={{ backgroundColor: "var(--st-backdrop)" }}
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 backdrop-blur-[10px]"
    >
      <div
        className="studio-paper-slip kx-mask-reveal kx-stage relative w-full max-w-md overflow-hidden p-5 sm:p-6"
        onPointerEnter={() => {
          if (loggedMlInPrompt > 0) setAutoTuckPaused(true);
        }}
      >
        {/* Chosen Spirit floating cleanly over frosted paper (no boxy background cage) */}
        <div className="relative flex items-center gap-4">
          <div className="relative flex shrink-0 flex-col items-center justify-center">
            <WatercolorChibiSprite
              spiritId={spirit.id}
              vitality={liveVitality}
              size={104}
              pose={
                celebratingGoal || loggedMlInPrompt > 0
                  ? "celebrate"
                  : waitingForFirstSip
                  ? "sleep"
                  : "idle"
              }
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--st-border)] bg-[var(--st-card-well)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--st-accent)] animate-pulse" />
              <span>
                {celebratingGoal
                  ? "Yay! Daily Goal Complete"
                  : isBreak
                  ? "Break Check-In"
                  : `${focusMinutesSinceSip}m Unbroken Focus`}
              </span>
            </div>

            <h2 id={headingId} className="studio-display text-xl font-bold leading-snug">
              {celebratingGoal
                ? `${spirit.name} is proud of you!`
                : loggedMlInPrompt > 0
                ? `${spirit.name} feels refreshed`
                : `${spirit.name} says grab 2 or 3 sips`}
            </h2>

            <p className="text-xs leading-relaxed opacity-85">
              {celebratingGoal
                ? `Earned +${metrics.todayXp} Dew XP (${metrics.hydrationStreakDays}d streak). Keep sipping past 100% anytime!`
                : isBreak
                ? `Break started after ${focusMinutesSinceSip}m of focus. Take a quick sip and rest your eyes across the room.`
                : `You have been focused for ${focusMinutesSinceSip}m straight. Tap a sip or drag the bar below.`}
            </p>

            <p className="text-[10.5px] font-medium opacity-70">
              {sharkCatUnlocked
                ? `Lv.${metrics.spiritLevel} Companion · ${metrics.unlockedSpiritIds.length}/8 Spirits unlocked · ${metrics.rawPct}% today`
                : `Day 1 goal unlocks Shark Cat & profile card cosmetics · ${metrics.rawPct}% today`}
            </p>
          </div>
        </div>

        {/* Live Day Progress Watery Bar */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="studio-digit">
              {formatWaterVolume(metrics.todayMl, hydration.unit)} /{" "}
              {formatWaterVolume(metrics.goalMl, hydration.unit)}
            </span>
            <span className="opacity-75">{remainingText}</span>
          </div>
          {onSetWaterTodayMl ? (
            <WateryProgressBar
              hydration={hydration}
              metrics={metrics}
              shift={hydrationShift}
              onSetTodayMl={handlePromptSetMl}
            />
          ) : (
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--st-card-well)]">
              <div
                className="h-full rounded-full bg-[var(--st-accent)] transition-all duration-300"
                style={{ width: `${Math.min(100, metrics.progressPct)}%` }}
              />
            </div>
          )}
        </div>

        {/* 1-Click Sip Choices Harmonized with Active Pomodoro Theme */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {sipChoices.map((choice) => (
            <button
              key={choice.title}
              type="button"
              data-magnetic={choice.recommended ? "5" : "3"}
              onClick={() => handlePromptSip(choice.ml, choice.title)}
              className={`studio-sketch-btn flex flex-col items-center justify-center gap-1 px-2 py-2.5 text-center transition-transform hover:-translate-y-0.5 ${
                pulseChoiceTitle === choice.title ? "kx-pulse-once" : ""
              } ${
                choice.recommended
                  ? "border-transparent bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                  : "border-[var(--st-border)] bg-[var(--st-card-well)] text-[var(--st-ink)] hover:border-[var(--st-accent)]"
              }`}
            >
              <SipDropletArt count={choice.count} />
              <span className="text-xs font-bold leading-tight">{choice.title}</span>
              <span className="studio-digit text-[10px] opacity-85">
                +{formatWaterVolume(choice.ml, hydration.unit, true)}
              </span>
            </button>
          ))}
        </div>

        {/* Deliberate Secondary Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--st-border)] pt-3 text-[11px]">
          <button
            type="button"
            onClick={() => onSnooze(20)}
            className="rounded-full border border-[var(--st-border)] bg-[var(--st-card-well)] px-3 py-1 font-medium opacity-85 transition hover:opacity-100"
          >
            Remind in 20m
          </button>
          {loggedMlInPrompt > 0 ? (
            <button
              type="button"
              onClick={() => (onDismiss ?? onAcknowledgeAlreadyDrank)()}
              className="studio-btn studio-btn-primary !min-h-8 !px-4 text-[11px]"
            >
              Done · Tuck {spirit.name.split(" ")[0]} away
            </button>
          ) : (
            <button
              type="button"
              onClick={onAcknowledgeAlreadyDrank}
              className="rounded-full px-3 py-1 font-medium opacity-75 transition hover:bg-[var(--st-card-well)] hover:opacity-100"
            >
              Already hydrated · Dismiss
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
