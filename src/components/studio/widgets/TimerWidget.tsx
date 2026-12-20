"use client";

import { useState } from "react";
import { BlurIconSwap } from "@/components/ui/BlurIconSwap";
import { SlidingTabGroup } from "@/components/ui/SlidingTabGroup";
import { CompanionCircularRing } from "@/components/studio/companions/CompanionCircularRing";
import { FlipCard } from "@/components/studio/FlipCard";
import { WatercolorChibiSprite } from "@/components/studio/WatercolorChibiArt";
import {
  PauseIcon,
  PipIcon,
  PlayIcon,
  ResetIcon,
} from "@/components/studio/StudyIcons";
import { formatWaterVolume, type HydrationMetrics } from "@/lib/studio/hydration";
import { formatDurationClock } from "@/lib/studio/studyScience";
import type {
  CompanionId,
  CompanionState,
  HydrationUnit,
  TimerMode,
  TimerPhase,
  TimerSettings,
  TimerVisualStyle,
} from "@/types/studio";

interface TimerWidgetProps {
  timerId: string;
  width: number;
  height: number;
  filmMode: boolean;
  timerSettings: TimerSettings;
  phase: TimerPhase;
  running: boolean;
  pomodoroCycle: number;
  displaySeconds: number;
  progress: number;
  isCountUp: boolean;
  earnedBreakSeconds: number;
  companionId: CompanionId;
  customCompanionUrl: string | null;
  subject: string;
  countsTowardStudy: boolean;
  isActiveTimer: boolean;
  hydrationMetrics?: HydrationMetrics;
  hydrationUnit?: HydrationUnit;
  onLogBreakSip?: () => void;
  onSelectActive: () => void;
  onChangeSubject: (subject: string) => void;
  onToggleCountsTowardStudy: (enabled: boolean) => void;
  onToggleRunning: () => void;
  onReset: () => void;
  onTogglePip: () => void;
  onSetMode: (mode: TimerMode) => void;
  onSetMarathonDuration: (seconds: number) => void;
  onUpdateSettings: (patch: Partial<TimerSettings>, reset?: boolean) => void;
  onSwitchPhase: (phase: TimerPhase) => void;
  onStartEarnedBreak: () => void;
  onFinishStopwatch: () => void;
}

export function TimerWidget({
  timerId,
  width,
  height,
  filmMode,
  timerSettings,
  phase,
  running,
  displaySeconds,
  progress,
  isCountUp,
  earnedBreakSeconds,
  companionId,
  customCompanionUrl,
  subject,
  countsTowardStudy,
  hydrationMetrics,
  hydrationUnit = "ml",
  onLogBreakSip,
  onSelectActive,
  onChangeSubject,
  onToggleCountsTowardStudy,
  onToggleRunning,
  onReset,
  onTogglePip,
  onSetMode,
  onSetMarathonDuration,
  onUpdateSettings,
  onSwitchPhase,
  onStartEarnedBreak,
  onFinishStopwatch,
}: TimerWidgetProps) {
  const [editingCustom, setEditingCustom] = useState(false);
  const [customHours, setCustomHours] = useState("24");
  const [customMins, setCustomMins] = useState("00");
  const [customSecs, setCustomSecs] = useState("00");

  const parts = formatDurationClock(displaySeconds);
  const effectiveW = Math.max(220, width);
  const effectiveH = Math.max(220, height);
  const ringSize = Math.max(
    124,
    Math.min(effectiveW - 32, effectiveH - (filmMode ? 24 : 138))
  );

  const companionState: CompanionState =
    phase !== "focus"
      ? "break"
      : running
      ? "focus"
      : displaySeconds === 0 && !isCountUp
      ? "celebrate"
      : "paused";

  const formattedString = parts.hasHours
    ? `${parts.hours}:${parts.minutes}:${parts.seconds}`
    : `${parts.minutes}:${parts.seconds}`;

  const ringDigitFontSize = `${Math.round(
    Math.max(24, ringSize * (parts.hasHours ? 0.185 : 0.25))
  )}px`;

  const heroFontSize = `${Math.round(
    Math.max(
      42,
      Math.min(
        effectiveW * (parts.hasHours ? 0.185 : 0.26),
        effectiveH * (filmMode ? 0.6 : 0.44)
      )
    )
  )}px`;

  const promptFontPx = Math.round(
    Math.max(16, Math.min(effectiveW * 0.03, effectiveH * 0.045, 42))
  );
  const flipCardSize = Math.round(
    Math.max(36, Math.min(effectiveW * (parts.hasHours ? 0.19 : 0.27), effectiveH * 0.42))
  );

  const applyCustomMarathon = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Math.max(0, Math.min(99, Number(customHours) || 0));
    const m = Math.max(0, Math.min(59, Number(customMins) || 0));
    const s = Math.max(0, Math.min(59, Number(customSecs) || 0));
    const total = h * 3600 + m * 60 + s;
    if (total > 0) {
      onSetMarathonDuration(total);
    }
    setEditingCustom(false);
  };

  const visualStyle = timerSettings.visualStyle;

  return (
    <div
      data-widget-visual="true"
      onPointerDown={onSelectActive}
      className="flex flex-col items-center gap-1 text-center sm:gap-2"
    >
      {/* Editable prompt directly above timer (Flocus signature!) */}
      {!filmMode ? (
        <input
          type="text"
          value={subject}
          onChange={(e) => onChangeSubject(e.target.value)}
          aria-label="What do you want to focus on"
          placeholder="What do you want to focus on?"
          style={{ fontSize: `${promptFontPx}px` }}
          className="studio-display studio-text-shadow w-full max-w-2xl border-0 bg-transparent text-center font-medium tracking-tight opacity-90 placeholder:text-[var(--st-ink-muted)] focus:opacity-100"
        />
      ) : (
        subject &&
        subject !== "What do you want to focus on?" && (
          <p
            style={{ fontSize: `${promptFontPx}px` }}
            className="studio-display studio-text-shadow font-medium opacity-90"
          >
            {subject}
          </p>
        )
      )}

      {/* Consistent Top Navigation Bar + Fixed-Height Sub-Bar */}
      {!filmMode && (
        <div className="flex flex-col items-center gap-1.5">
          <SlidingTabGroup<TimerMode>
            role="group"
            ariaLabel="Timer modes"
            activeId={timerSettings.mode}
            onChange={(m) => {
              setEditingCustom(false);
              onSetMode(m);
            }}
            className="kx-glide-track--underline studio-text-shadow max-w-full overflow-x-auto text-[11px] font-semibold tracking-[0.12em] uppercase"
            buttonClassName="min-h-[28px] whitespace-nowrap px-2 py-0.5 text-[11px]"
            items={[
              { id: "marathon", label: "24h Timer" },
              { id: "pomodoro", label: "Pomodoro" },
              { id: "flowtime", label: "Flowtime" },
              { id: "stopwatch", label: "Stopwatch" },
            ]}
          />

          {/* Uniform-height mode sub-bar keeps the timer ring vertically anchored across mode switches */}
          <div className="flex max-w-full min-h-[30px] flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-black/28 px-3 py-0.5 text-[11px] opacity-90">
            {timerSettings.mode === "marathon" && (
              <>
                {[
                  { label: "1h", sec: 3600 },
                  { label: "3h", sec: 3 * 3600 },
                  { label: "6h", sec: 6 * 3600 },
                  { label: "12h", sec: 12 * 3600 },
                  { label: "24h", sec: 24 * 3600 },
                ].map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setEditingCustom(false);
                      onSetMarathonDuration(p.sec);
                    }}
                    className={`min-h-[26px] rounded-full px-2.5 py-0.5 transition-colors ${
                      timerSettings.marathonDurationSeconds === p.sec
                        ? "bg-white/18 font-semibold text-white"
                        : "opacity-70 hover:bg-white/10 hover:opacity-100"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setEditingCustom((v) => !v)}
                  className={`rounded-full px-2 py-0.5 transition-colors ${
                    editingCustom
                      ? "bg-white/18 font-semibold text-white"
                      : "opacity-75 hover:bg-white/10 hover:opacity-100"
                  }`}
                >
                  Custom
                </button>
              </>
            )}

            {timerSettings.mode === "pomodoro" && (
              <>
                {(
                  [
                    ["focus", "Focus"],
                    ["short-break", "Short Break"],
                    ["long-break", "Long Break"],
                  ] as const
                ).map(([p, label]) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onSwitchPhase(p)}
                    className={`rounded-full px-2 py-0.5 font-medium transition-colors ${
                      phase === p
                        ? "bg-white/20 font-semibold text-white"
                        : "opacity-70 hover:bg-white/10 hover:opacity-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <span aria-hidden="true" className="opacity-35">
                  |
                </span>
                {(
                  [
                    ["25/5", 25, 5],
                    ["50/10", 50, 10],
                    ["40/20", 40, 20],
                  ] as const
                ).map(([label, f, b]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() =>
                      onUpdateSettings(
                        {
                          pomodoroFocusMinutes: f,
                          pomodoroShortBreakMinutes: b,
                        },
                        true
                      )
                    }
                    className={`rounded-full px-1.5 py-0.5 transition-colors ${
                      timerSettings.pomodoroFocusMinutes === f &&
                      timerSettings.pomodoroShortBreakMinutes === b
                        ? "font-semibold text-[var(--st-accent)] opacity-100"
                        : "opacity-70 hover:opacity-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </>
            )}

            {timerSettings.mode === "flowtime" && (
              <>
                <span className="opacity-70">Break earn:</span>
                {(
                  [
                    ["15%", 0.15],
                    ["20%", 0.2],
                    ["25%", 0.25],
                  ] as const
                ).map(([label, ratio]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onUpdateSettings({ flowtimeBreakRatio: ratio })}
                    className={`rounded-full px-2 py-0.5 transition-colors ${
                      timerSettings.flowtimeBreakRatio === ratio
                        ? "bg-white/18 font-semibold text-white"
                        : "opacity-70 hover:bg-white/10 hover:opacity-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </>
            )}

            {timerSettings.mode === "stopwatch" && (
              <span className="opacity-80">
                Count up freely · Log session anytime
              </span>
            )}
          </div>

          {editingCustom && timerSettings.mode === "marathon" && (
            <form
              onSubmit={applyCustomMarathon}
              className="studio-panel flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl px-3 py-1 text-xs"
            >
              <label className="sr-only" htmlFor={`custom-h-${timerId}`}>
                Hours
              </label>
              <input
                id={`custom-h-${timerId}`}
                type="number"
                min={0}
                max={99}
                value={customHours}
                onChange={(e) => setCustomHours(e.target.value)}
                className="w-10 rounded-lg bg-white/10 px-1 py-0.5 text-center"
              />
              <span>h</span>
              <label className="sr-only" htmlFor={`custom-m-${timerId}`}>
                Minutes
              </label>
              <input
                id={`custom-m-${timerId}`}
                type="number"
                min={0}
                max={59}
                value={customMins}
                onChange={(e) => setCustomMins(e.target.value)}
                className="w-10 rounded-lg bg-white/10 px-1 py-0.5 text-center"
              />
              <span>m</span>
              <label className="sr-only" htmlFor={`custom-s-${timerId}`}>
                Seconds
              </label>
              <input
                id={`custom-s-${timerId}`}
                type="number"
                min={0}
                max={59}
                value={customSecs}
                onChange={(e) => setCustomSecs(e.target.value)}
                className="w-10 rounded-lg bg-white/10 px-1 py-0.5 text-center"
              />
              <span>s</span>
              <button
                type="submit"
                className="studio-btn studio-btn-primary !min-h-6 !px-3 !py-0.5 text-xs"
              >
                Set
              </button>
            </form>
          )}
        </div>
      )}

      {/* Visual Style Dispatcher */}
      {visualStyle === "flocus-hero" ? (
        <div className="flex flex-col items-center gap-2 py-2">
          <div
            className="studio-digit studio-text-shadow font-extrabold leading-none tracking-[-0.03em]"
            style={{ fontSize: heroFontSize }}
            aria-live="off"
          >
            {formattedString}
          </div>
          {timerSettings.mode === "flowtime" && phase === "focus" && (
            <span className="studio-text-shadow text-xs opacity-80">
              Earned break:{" "}
              <strong className="text-[var(--st-secondary)]">
                {Math.round(earnedBreakSeconds / 60)}m
              </strong>
            </span>
          )}
          {!filmMode && (
            <MinimalControlsRow
              running={running}
              mode={timerSettings.mode}
              phase={phase}
              earnedBreakSeconds={earnedBreakSeconds}
              onToggleRunning={onToggleRunning}
              onReset={onReset}
              onTogglePip={onTogglePip}
              onStartEarnedBreak={onStartEarnedBreak}
              onFinishStopwatch={onFinishStopwatch}
            />
          )}
        </div>
      ) : visualStyle === "editorial-flip" ? (
        <div className="flex flex-col items-center gap-4 py-3">
          <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5 sm:gap-3">
            {parts.hasHours && (
              <>
                <FlipCard value={parts.hours} label="HR" cardSize={flipCardSize} />
                <span className="studio-display text-3xl opacity-50">:</span>
              </>
            )}
            <FlipCard value={parts.minutes} label="MIN" cardSize={flipCardSize} />
            <span className="studio-display text-3xl opacity-50">:</span>
            <FlipCard value={parts.seconds} label="SEC" cardSize={flipCardSize} />
          </div>
          {!filmMode && (
            <MinimalControlsRow
              running={running}
              mode={timerSettings.mode}
              phase={phase}
              earnedBreakSeconds={earnedBreakSeconds}
              onToggleRunning={onToggleRunning}
              onReset={onReset}
              onTogglePip={onTogglePip}
              onStartEarnedBreak={onStartEarnedBreak}
              onFinishStopwatch={onFinishStopwatch}
            />
          )}
        </div>
      ) : (
        <CompanionCircularRing
          progress={progress}
          visualStyle={visualStyle}
          companionId={companionId}
          companionState={companionState}
          customCompanionUrl={customCompanionUrl}
          hydrationVitality={hydrationMetrics?.vitality}
          evolutionStage={hydrationMetrics?.evolutionStage}
          isCountUp={isCountUp}
          sizePx={ringSize}
        >
          <div
            className="studio-digit studio-text-shadow font-bold leading-none tracking-[-0.025em]"
            style={{ fontSize: ringDigitFontSize }}
            aria-live="off"
          >
            {formattedString}
          </div>

          {/* On small rings the break button already shows the earned minutes. */}
          {timerSettings.mode === "flowtime" && phase === "focus" && (filmMode || ringSize >= 192) && (
            <span className="mt-1 text-[11px] opacity-85">
              Earned break:{" "}
              <strong className="text-[var(--st-secondary)]">
                {Math.round(earnedBreakSeconds / 60)}m
              </strong>
            </span>
          )}

          {!filmMode && (
            <MinimalControlsRow
              running={running}
              mode={timerSettings.mode}
              phase={phase}
              earnedBreakSeconds={earnedBreakSeconds}
              onToggleRunning={onToggleRunning}
              onReset={onReset}
              onTogglePip={onTogglePip}
              onStartEarnedBreak={onStartEarnedBreak}
              onFinishStopwatch={onFinishStopwatch}
            />
          )}
        </CompanionCircularRing>
      )}

      {/* Calm Visual Style Switcher below ring */}
      {!filmMode && (
        <div className="mt-1.5 flex max-w-full flex-col items-center gap-1.5">
          <div className="studio-text-shadow flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full bg-black/28 px-2 py-0.5 text-[10px] tracking-wider uppercase opacity-90 transition-opacity hover:opacity-100">
            <SlidingTabGroup<TimerVisualStyle>
              role="group"
              ariaLabel="Timer visual style"
              activeId={timerSettings.visualStyle}
              onChange={(styleId) => onUpdateSettings({ visualStyle: styleId })}
              className="kx-glide-track--soft max-w-full overflow-x-auto !border-0 !bg-transparent !p-0.5"
              buttonClassName="whitespace-nowrap rounded-full px-2 py-0.5 text-[10px]"
              items={[
                { id: "companion-ring", label: "Companion Ring" },
                { id: "precision-arc", label: "iPhone Arc" },
                { id: "flocus-hero", label: "Clean Type" },
                { id: "editorial-flip", label: "Flip" },
              ]}
            />
            <span aria-hidden="true" className="opacity-35">
              |
            </span>
            <button
              type="button"
              onClick={() => onToggleCountsTowardStudy(!countsTowardStudy)}
              title="Toggle whether completed blocks count toward Study Heatmap & Leaderboard"
              className={`pr-1.5 ${
                countsTowardStudy
                  ? "opacity-75 hover:opacity-100"
                  : "font-semibold text-amber-300 opacity-100"
              }`}
            >
              {countsTowardStudy ? "Study Log: On" : "Personal Timer"}
            </button>
          </div>

          {phase !== "focus" && hydrationMetrics && onLogBreakSip && (
            <div className="studio-paper-card flex flex-wrap items-center justify-center gap-2 rounded-full border border-[var(--st-border)] bg-[var(--st-surface-paper)] px-2.5 py-0.5 text-[11px] backdrop-blur-md">
              <WatercolorChibiSprite
                spiritId={hydrationMetrics.activeSpirit.id}
                vitality={hydrationMetrics.vitality}
                size={22}
              />
              <span className="studio-digit font-medium">
                {formatWaterVolume(hydrationMetrics.todayMl, hydrationUnit, true)} /{" "}
                {formatWaterVolume(hydrationMetrics.goalMl, hydrationUnit, true)}
              </span>
              <button
                type="button"
                data-magnetic="4"
                onClick={onLogBreakSip}
                className="studio-btn studio-btn-primary !min-h-6 !px-2.5 !py-0.5 text-[10px] font-bold"
              >
                +200 ml Sip
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MinimalControlsRow({
  running,
  mode,
  phase,
  earnedBreakSeconds,
  onToggleRunning,
  onReset,
  onTogglePip,
  onStartEarnedBreak,
  onFinishStopwatch,
}: {
  running: boolean;
  mode: TimerMode;
  phase: TimerPhase;
  earnedBreakSeconds: number;
  onToggleRunning: () => void;
  onReset: () => void;
  onTogglePip: () => void;
  onStartEarnedBreak: () => void;
  onFinishStopwatch: () => void;
}) {
  return (
    <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        data-magnetic="5"
        onClick={onToggleRunning}
        aria-label={running ? "Pause timer" : "Start timer"}
        className="studio-icon-btn !h-12 !w-12 !rounded-full bg-[var(--st-accent)] !text-[var(--st-on-accent)] !opacity-100 shadow-lg hover:brightness-105 sm:!h-10 sm:!w-10 sm:bg-white/12 sm:!text-white sm:!opacity-90 sm:shadow-none sm:hover:bg-white/22"
      >
        <BlurIconSwap
          active={running}
          activeIcon={<PauseIcon className="h-5 w-5 sm:h-4 sm:w-4" />}
          inactiveIcon={<PlayIcon className="h-5 w-5 translate-x-0.5 sm:h-4 sm:w-4" />}
        />
      </button>

      <button
        type="button"
        data-magnetic="4"
        onClick={onReset}
        aria-label="Reset timer"
        className="studio-icon-btn !h-11 !w-11 !rounded-full sm:!h-10 sm:!w-10"
      >
        <ResetIcon className="h-4 w-4" />
      </button>

      <button
        type="button"
        data-magnetic="4"
        onClick={onTogglePip}
        aria-label="Picture in Picture timer"
        className="studio-icon-btn !h-11 !w-11 !rounded-full sm:!h-10 sm:!w-10"
      >
        <PipIcon className="h-4 w-4" />
      </button>

      {mode === "flowtime" && phase === "focus" && (
        <button
          type="button"
          onClick={onStartEarnedBreak}
          className="studio-btn !min-h-8 !px-3 text-xs"
        >
          Take {Math.round(earnedBreakSeconds / 60)}m Break
        </button>
      )}

      {mode === "stopwatch" && (
        <button
          type="button"
          onClick={onFinishStopwatch}
          className="studio-btn !min-h-8 !px-3 text-xs"
        >
          Log & Reset
        </button>
      )}
    </div>
  );
}
