"use client";

import { useEffect, useRef, useState } from "react";
import {
  BatteryStateIcon,
  BoltIcon,
} from "@/components/studio/StudyIcons";
import type { BatterySettings, BatteryVisualStyle } from "@/types/studio";

interface BatteryManagerLike extends EventTarget {
  readonly charging: boolean;
  readonly chargingTime: number;
  readonly dischargingTime: number;
  readonly level: number;
}

interface NavigatorWithBattery extends Navigator {
  getBattery?: () => Promise<BatteryManagerLike>;
  brave?: { isBrave?: () => Promise<boolean> };
}

export interface LiveBatterySnapshot {
  supported: boolean;
  blockedBy?: "brave" | "unsupported";
  ready: boolean;
  levelPct: number;
  charging: boolean;
  activelyCharging: boolean;
  chargingTimeSec: number | null;
  dischargingTimeSec: number | null;
  ratePerHour: number | null;
  rateSource: "measured" | "estimated" | "pending";
}

interface RateSample {
  atMs: number;
  level: number;
  charging: boolean;
}

export function useBatteryTelemetry(): LiveBatterySnapshot {
  const [snapshot, setSnapshot] = useState<LiveBatterySnapshot>({
    supported: true,
    ready: false,
    levelPct: 100,
    charging: false,
    activelyCharging: false,
    chargingTimeSec: null,
    dischargingTimeSec: null,
    ratePerHour: null,
    rateSource: "pending",
  });
  const samplesRef = useRef<RateSample[]>([]);

  useEffect(() => {
    const nav = typeof navigator !== "undefined" ? (navigator as NavigatorWithBattery) : null;
    if (!nav?.getBattery) {
      const id = window.requestAnimationFrame(() => {
        setSnapshot({
          supported: false,
          blockedBy: "unsupported",
          ready: true,
          levelPct: 0,
          charging: false,
          activelyCharging: false,
          chargingTimeSec: null,
          dischargingTimeSec: null,
          ratePerHour: null,
          rateSource: "pending",
        });
      });
      return () => window.cancelAnimationFrame(id);
    }

    let active = true;
    let manager: BatteryManagerLike | null = null;
    let isBraveBrowser = false;

    const updateFromManager = (battery: BatteryManagerLike) => {
      if (!active) return;
      const now = Date.now();
      const level = Math.max(0, Math.min(1, battery.level));
      const levelPct = Math.round(level * 100);
      const rawCharging = Boolean(battery.charging);

      // Brave permanently stubs navigator.getBattery() at { level: 1, charging: true, chargingTime: 0, dischargingTime: Infinity }
      const isBraveSpoof =
        isBraveBrowser &&
        rawCharging &&
        levelPct === 100 &&
        battery.chargingTime === 0 &&
        !Number.isFinite(battery.dischargingTime);

      if (isBraveSpoof) {
        setSnapshot({
          supported: false,
          blockedBy: "brave",
          ready: true,
          levelPct: 0,
          charging: false,
          activelyCharging: false,
          chargingTimeSec: null,
          dischargingTimeSec: null,
          ratePerHour: null,
          rateSource: "pending",
        });
        return;
      }

      const hasValidDischargeEta =
        Number.isFinite(battery.dischargingTime) && battery.dischargingTime > 0;
      const hasValidChargeEta =
        Number.isFinite(battery.chargingTime) && battery.chargingTime > 0;

      // Some Chromium/macOS builds populate dischargingTime slightly before clearing charging flag
      const charging =
        rawCharging && !(hasValidDischargeEta && !hasValidChargeEta);
      const activelyCharging = charging && levelPct < 99;

      const chargingTimeSec =
        charging && hasValidChargeEta ? Math.round(battery.chargingTime) : null;
      const dischargingTimeSec =
        !charging && hasValidDischargeEta
          ? Math.round(battery.dischargingTime)
          : null;

      const prevSamples = samplesRef.current;
      const last = prevSamples[prevSamples.length - 1];
      if (last && last.charging !== charging) {
        samplesRef.current = [{ atMs: now, level, charging }];
      } else if (!last || Math.abs(level - last.level) >= 0.004 || now - last.atMs >= 15000) {
        samplesRef.current = [...prevSamples, { atMs: now, level, charging }].slice(-12);
      }

      let ratePerHour: number | null = null;
      let rateSource: LiveBatterySnapshot["rateSource"] = "pending";

      const samples = samplesRef.current;
      const first = samples[0];
      const latest = samples[samples.length - 1];
      if (
        first &&
        latest &&
        latest.atMs - first.atMs >= 5000 &&
        Math.abs(latest.level - first.level) >= 0.008
      ) {
        const hours = (latest.atMs - first.atMs) / 3_600_000;
        ratePerHour = ((latest.level - first.level) * 100) / hours;
        rateSource = "measured";
      } else if (activelyCharging && chargingTimeSec && level < 0.995) {
        ratePerHour = ((1 - level) * 100) / (chargingTimeSec / 3600);
        rateSource = "estimated";
      } else if (!charging && dischargingTimeSec && level > 0.01) {
        ratePerHour = -((level * 100) / (dischargingTimeSec / 3600));
        rateSource = "estimated";
      }

      setSnapshot({
        supported: true,
        ready: true,
        levelPct,
        charging,
        activelyCharging,
        chargingTimeSec,
        dischargingTimeSec,
        ratePerHour,
        rateSource,
      });
    };

    const pollFresh = () => {
      if (!active || !nav.getBattery) return;
      nav
        .getBattery()
        .then((bat) => {
          if (!active) return;
          if (manager !== bat) manager = bat;
          updateFromManager(bat);
        })
        .catch(() => {
          if (!active) return;
          setSnapshot((prev) => ({
            ...prev,
            supported: false,
            blockedBy: "unsupported",
            ready: true,
          }));
        });
    };

    const handleEvent = () => {
      if (manager) updateFromManager(manager);
      pollFresh();
    };

    Promise.all([
      nav.brave?.isBrave?.().catch(() => false) ?? Promise.resolve(false),
      nav.getBattery(),
    ])
      .then(([braveFlag, bat]) => {
        if (!active) return;
        isBraveBrowser = Boolean(braveFlag);
        manager = bat;
        updateFromManager(bat);
        bat.addEventListener("chargingchange", handleEvent);
        bat.addEventListener("levelchange", handleEvent);
        bat.addEventListener("chargingtimechange", handleEvent);
        bat.addEventListener("dischargingtimechange", handleEvent);
      })
      .catch(() => {
        if (!active) return;
        setSnapshot((prev) => ({
          ...prev,
          supported: false,
          blockedBy: "unsupported",
          ready: true,
        }));
      });

    const pollTimer = window.setInterval(pollFresh, 1000);
    window.addEventListener("focus", pollFresh);
    document.addEventListener("visibilitychange", pollFresh);

    return () => {
      active = false;
      window.clearInterval(pollTimer);
      window.removeEventListener("focus", pollFresh);
      document.removeEventListener("visibilitychange", pollFresh);
      if (manager) {
        manager.removeEventListener("chargingchange", handleEvent);
        manager.removeEventListener("levelchange", handleEvent);
        manager.removeEventListener("chargingtimechange", handleEvent);
        manager.removeEventListener("dischargingtimechange", handleEvent);
      }
    };
  }, []);

  return snapshot;
}

function formatDurationCompact(seconds: number): string {
  const minsTotal = Math.max(1, Math.round(seconds / 60));
  const hrs = Math.floor(minsTotal / 60);
  const mins = minsTotal % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function formatRateLabel(
  ratePerHour: number | null,
  rateSource: LiveBatterySnapshot["rateSource"]
): string {
  if (ratePerHour === null || !Number.isFinite(ratePerHour)) {
    return "Measuring speed";
  }
  const rounded = Math.round(ratePerHour);
  const sign = rounded > 0 ? "+" : "";
  const prefix = rateSource === "estimated" ? "~" : "";
  return `${prefix}${sign}${rounded}%/h`;
}

interface BatteryWidgetProps {
  config: BatterySettings;
  telemetry: LiveBatterySnapshot;
  width?: number;
  height?: number;
  filmMode: boolean;
  onUpdate: (patch: Partial<BatterySettings>) => void;
}

export function BatteryWidget({
  config,
  telemetry,
  width = 260,
  height = 62,
  filmMode,
  onUpdate,
}: BatteryWidgetProps) {
  const scaleFactor = Math.max(0.85, Math.min(2.6, Math.min(width / 230, height / 58)));
  const digitPx = Math.round(20 * scaleFactor);
  const subPx = Math.max(10, Math.round(11 * scaleFactor));
  const iconPx = Math.max(16, Math.round(20 * scaleFactor));

  const isLow =
    telemetry.supported &&
    telemetry.ready &&
    !telemetry.charging &&
    telemetry.levelPct <= config.lowThresholdPct;
  const isFull = telemetry.charging && telemetry.levelPct >= 99;

  const toneClass = !telemetry.supported
    ? "opacity-75"
    : telemetry.activelyCharging
    ? "text-emerald-300"
    : isLow
    ? "text-amber-300"
    : "text-[var(--st-ink)]";

  const statusText = !telemetry.supported
    ? telemetry.blockedBy === "brave"
      ? "Blocked by Brave"
      : "Sensor unavailable"
    : !telemetry.ready
    ? "Reading..."
    : isFull
    ? "Full"
    : telemetry.activelyCharging
    ? "Charging"
    : "On battery";

  const etaText = !telemetry.supported
    ? telemetry.blockedBy === "brave"
      ? "Use Chrome/Edge for live % & charger state"
      : "Browser blocks battery readout"
    : !telemetry.ready
    ? null
    : isFull
    ? "Plugged in"
    : telemetry.activelyCharging
    ? telemetry.chargingTimeSec
      ? `${formatDurationCompact(telemetry.chargingTimeSec)} to full`
      : "Estimating ETA"
    : telemetry.dischargingTimeSec
    ? `${formatDurationCompact(telemetry.dischargingTimeSec)} left`
    : "Estimating ETA";

  const rateText =
    !telemetry.supported || !telemetry.ready || isFull
      ? null
      : formatRateLabel(telemetry.ratePerHour, telemetry.rateSource);

  const metaParts: string[] = [];
  if (config.showTimeRemaining && etaText) metaParts.push(etaText);
  if (telemetry.supported && config.showChargeRate && rateText) metaParts.push(rateText);

  const shellClass =
    config.style === "pill"
      ? "rounded-2xl border border-[var(--st-border)] bg-[var(--st-surface)] px-3.5 py-2 backdrop-blur-md"
      : config.style === "bar"
      ? "rounded-2xl border border-[var(--st-border)] bg-black/30 px-3.5 py-2.5 backdrop-blur-md"
      : "";

  return (
    <div className="group/bat flex w-full flex-col gap-1">
      <div className={`flex flex-col gap-1 ${shellClass}`}>
        <div className="flex flex-wrap items-center gap-2">
          <BatteryStateIcon
            levelPct={telemetry.levelPct}
            charging={telemetry.activelyCharging}
            unavailable={!telemetry.supported}
            style={{ width: iconPx, height: iconPx }}
            className={`shrink-0 ${toneClass}`}
          />

          {config.showPercentage && telemetry.supported && (
            <span
              style={{ fontSize: `${digitPx}px` }}
              className="studio-digit studio-text-shadow font-semibold leading-none tracking-tight"
            >
              {telemetry.ready ? `${telemetry.levelPct}%` : "--"}
            </span>
          )}

          {(config.showChargingState || !telemetry.supported) && (
            <span
              style={{ fontSize: `${subPx}px` }}
              className={`studio-text-shadow inline-flex items-center gap-1 font-medium ${toneClass}`}
            >
              {telemetry.activelyCharging && telemetry.supported && (
                <BoltIcon className="h-3 w-3 shrink-0" />
              )}
              <span>{statusText}</span>
            </span>
          )}
        </div>

        {config.style === "bar" && telemetry.supported && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                telemetry.activelyCharging
                  ? "bg-emerald-400"
                  : isLow
                  ? "bg-amber-400"
                  : "bg-[var(--st-accent)]"
              }`}
              style={{ width: `${telemetry.levelPct}%` }}
            />
          </div>
        )}

        {metaParts.length > 0 && (
          <p
            style={{ fontSize: `${Math.max(10, subPx - 1)}px` }}
            className="studio-digit studio-text-shadow opacity-75"
          >
            {metaParts.join(" · ")}
          </p>
        )}
      </div>

      {!filmMode && (
        <div className="hidden flex-wrap items-center gap-1 text-[10px] opacity-0 transition-opacity md:flex group-hover/bat:opacity-100 focus-within:opacity-100">
          {(["minimal", "pill", "bar"] as BatteryVisualStyle[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => onUpdate({ style: st })}
              className={`rounded-full px-2 py-0.5 capitalize transition-colors ${
                config.style === st
                  ? "bg-[var(--st-accent)] text-[var(--st-on-accent)] font-semibold"
                  : "bg-black/45 text-white/80 hover:bg-black/65"
              }`}
            >
              {st}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onUpdate({ showPercentage: !config.showPercentage })}
            aria-pressed={config.showPercentage}
            className={`rounded-full px-2 py-0.5 ${
              config.showPercentage
                ? "bg-white/25 font-semibold"
                : "bg-black/45 text-white/75"
            }`}
          >
            %
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ showChargingState: !config.showChargingState })}
            aria-pressed={config.showChargingState}
            className={`rounded-full px-2 py-0.5 ${
              config.showChargingState
                ? "bg-white/25 font-semibold"
                : "bg-black/45 text-white/75"
            }`}
          >
            Status
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ showTimeRemaining: !config.showTimeRemaining })}
            aria-pressed={config.showTimeRemaining}
            className={`rounded-full px-2 py-0.5 ${
              config.showTimeRemaining
                ? "bg-white/25 font-semibold"
                : "bg-black/45 text-white/75"
            }`}
          >
            ETA
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ showChargeRate: !config.showChargeRate })}
            aria-pressed={config.showChargeRate}
            className={`rounded-full px-2 py-0.5 ${
              config.showChargeRate
                ? "bg-white/25 font-semibold"
                : "bg-black/45 text-white/75"
            }`}
          >
            Speed
          </button>
        </div>
      )}
    </div>
  );
}
