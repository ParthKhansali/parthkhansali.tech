"use client";

import { useEffect, useRef, useState } from "react";
import { FlipCard } from "@/components/studio/FlipCard";
import { CloseIcon } from "@/components/studio/StudyIcons";
import type { ClockConfig, ClockVisualStyle } from "@/types/studio";

interface ClockWidgetProps {
  config: ClockConfig;
  nowMs: number;
  width?: number;
  height?: number;
  filmMode: boolean;
  canRemove: boolean;
  onUpdate: (id: string, patch: Partial<ClockConfig>) => void;
  onRemove: (id: string) => void;
  onEasterEgg?: () => void;
}

const TIMEZONE_OPTIONS = [
  { value: "local", label: "Local Time" },
  { value: "Asia/Kolkata", label: "India (IST)" },
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "New York" },
  { value: "Europe/London", label: "London" },
  { value: "Asia/Tokyo", label: "Tokyo" },
];

export function ClockWidget({
  config,
  nowMs,
  width = 240,
  height = 82,
  filmMode,
  canRemove,
  onUpdate,
  onRemove,
  onEasterEgg,
}: ClockWidgetProps) {
  const [showPrefs, setShowPrefs] = useState(false);
  const [menuPlacement, setMenuPlacement] = useState<{
    upward: boolean;
    alignRight: boolean;
  }>({ upward: false, alignRight: false });
  const optionsBtnRef = useRef<HTMLButtonElement | null>(null);
  const prefsRef = useRef<HTMLDivElement | null>(null);
  const clicksRef = useRef<{ count: number; lastAt: number }>({
    count: 0,
    lastAt: 0,
  });

  useEffect(() => {
    if (!showPrefs) return;
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        prefsRef.current?.contains(target) ||
        optionsBtnRef.current?.contains(target)
      ) {
        return;
      }
      setShowPrefs(false);
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowPrefs(false);
      }
    };
    window.addEventListener("pointerdown", handleOutside, true);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("pointerdown", handleOutside, true);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showPrefs]);

  const togglePrefsMenu = () => {
    if (!showPrefs) {
      const r = optionsBtnRef.current?.getBoundingClientRect();
      if (r && typeof window !== "undefined") {
        setMenuPlacement({
          upward: r.bottom + 210 > window.innerHeight && r.top > 210,
          alignRight: r.left + 264 > window.innerWidth - 8,
        });
      }
    }
    setShowPrefs((s) => !s);
  };

  const handleReadoutClick = () => {
    const now = Date.now();
    const withinWindow = now - clicksRef.current.lastAt < 1800;
    const nextCount = withinWindow ? clicksRef.current.count + 1 : 1;
    clicksRef.current = { count: nextCount, lastAt: now };
    if (nextCount >= 5) {
      clicksRef.current.count = 0;
      onEasterEgg?.();
    }
  };

  const effW = Math.max(140, width);
  const effH = Math.max(64, height);
  const digitPx = Math.round(
    Math.max(22, Math.min(effW / (config.showSeconds ? 5.1 : 3.8), effH * 0.48))
  );
  const secPx = Math.round(Math.max(13, digitPx * 0.62));
  const periodPx = Math.round(Math.max(10, digitPx * 0.36));
  const datePx = Math.round(Math.max(11, Math.min(digitPx * 0.32, effW * 0.06, 40)));
  const analogPx = Math.round(Math.max(54, Math.min(effW * 0.42, effH - 28)));

  const ready = nowMs > 0;
  const dateObj = ready ? new Date(nowMs) : null;
  const tzOpt = config.timeZone === "local" ? undefined : config.timeZone;

  const timeParts = dateObj
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: tzOpt,
        hour: "2-digit",
        minute: "2-digit",
        second: config.showSeconds ? "2-digit" : undefined,
        hour12: config.format === "12h",
      }).formatToParts(dateObj)
    : [];

  const hourStr = dateObj ? (timeParts.find((p) => p.type === "hour")?.value ?? "12") : "--";
  const minStr = dateObj ? (timeParts.find((p) => p.type === "minute")?.value ?? "00") : "--";
  const secStr = dateObj
    ? (timeParts.find((p) => p.type === "second")?.value ?? "")
    : config.showSeconds
    ? "--"
    : "";
  const dayPeriod = dateObj ? (timeParts.find((p) => p.type === "dayPeriod")?.value ?? "") : "";

  const dateLine = dateObj
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: tzOpt,
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(dateObj)
    : "Local clock";

  const h24 = dateObj
    ? Number(
        new Intl.DateTimeFormat("en-US", {
          timeZone: tzOpt,
          hour: "numeric",
          hour12: false,
        }).format(dateObj)
      )
    : 0;
  const minNum = dateObj ? Number(minStr) : 0;
  const secNum = dateObj ? Number(secStr || dateObj.getSeconds()) : 0;
  const secDeg = secNum * 6;
  const minDeg = minNum * 6 + secNum * 0.1;
  const hourDeg = ((h24 % 12) + minNum / 60) * 30;

  return (
    <div data-widget-visual="true" className="group/clk flex w-fit max-w-full flex-col gap-0.5">
      {config.style === "flip" ? (
        <div onClick={handleReadoutClick} className="cursor-pointer">
          <div className={`flex items-center ${effW < 230 ? "gap-1" : "gap-1.5"}`}>
            <FlipCard
              value={hourStr}
              cardSize={Math.max(
                28,
                Math.min(
                  Math.round(effW * (config.showSeconds ? 0.18 : 0.27)),
                  Math.round(digitPx * 1.15)
                )
              )}
            />
            <span
              className="studio-display studio-text-shadow font-bold opacity-60"
              style={{ fontSize: `${Math.round(digitPx * 0.65)}px` }}
            >
              :
            </span>
            <FlipCard
              value={minStr}
              cardSize={Math.max(
                28,
                Math.min(
                  Math.round(effW * (config.showSeconds ? 0.18 : 0.27)),
                  Math.round(digitPx * 1.15)
                )
              )}
            />
            {config.showSeconds && (
              <>
                <span
                  className="studio-display studio-text-shadow font-bold opacity-60"
                  style={{ fontSize: `${Math.round(digitPx * 0.55)}px` }}
                >
                  :
                </span>
                <FlipCard
                  value={secStr}
                  cardSize={Math.max(
                    24,
                    Math.min(Math.round(effW * 0.16), Math.round(digitPx * 0.92))
                  )}
                />
              </>
            )}
            {dayPeriod && (
              <span
                className="studio-text-shadow ml-1 font-semibold uppercase tracking-wider opacity-80"
                style={{ fontSize: `${periodPx}px` }}
              >
                {dayPeriod}
              </span>
            )}
          </div>
          {config.showDate && (
            <div
              className="studio-text-shadow mt-1.5 flex items-center gap-2 opacity-80"
              style={{ fontSize: `${datePx}px` }}
            >
              <span>{dateLine}</span>
              {config.timeZone !== "local" && <span>· {config.label}</span>}
            </div>
          )}
        </div>
      ) : config.style === "analog" ? (
        <div
          onClick={handleReadoutClick}
          className="flex cursor-pointer flex-wrap items-center gap-3"
        >
          <svg
            viewBox="0 0 100 100"
            style={{ width: analogPx, height: analogPx }}
            className="shrink-0"
            role="img"
            aria-label={`Analog clock ${hourStr}:${minStr}`}
          >
            <circle cx="50" cy="50" r="45" fill="none" stroke="var(--st-border)" strokeWidth="2.5" />
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="26"
              stroke="var(--st-ink)"
              strokeWidth="3"
              strokeLinecap="round"
              transform={`rotate(${hourDeg} 50 50)`}
            />
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="16"
              stroke="var(--st-ink)"
              strokeWidth="2.2"
              strokeLinecap="round"
              transform={`rotate(${minDeg} 50 50)`}
            />
            {config.showSeconds && (
              <line
                x1="50"
                y1="56"
                x2="50"
                y2="13"
                stroke="var(--st-accent)"
                strokeWidth="1.4"
                strokeLinecap="round"
                transform={`rotate(${secDeg} 50 50)`}
              />
            )}
            <circle cx="50" cy="50" r="3" fill="var(--st-accent)" />
          </svg>
          <div>
            <div
              className="studio-digit studio-text-shadow font-bold leading-none"
              style={{ fontSize: `${Math.round(digitPx * 0.78)}px` }}
            >
              {hourStr}:{minStr}
              {config.showSeconds && (
                <span style={{ fontSize: `${Math.round(secPx * 0.78)}px` }} className="opacity-80">
                  :{secStr}
                </span>
              )}{" "}
              {dayPeriod && (
                <span style={{ fontSize: `${Math.round(periodPx * 0.85)}px` }} className="opacity-75">
                  {dayPeriod}
                </span>
              )}
            </div>
            {config.showDate && (
              <span
                className="studio-text-shadow mt-1 block opacity-75"
                style={{ fontSize: `${datePx}px` }}
              >
                {dateLine}
              </span>
            )}
          </div>
        </div>
      ) : (
        <div onClick={handleReadoutClick} className="cursor-pointer">
          <div
            className="studio-digit studio-text-shadow flex items-baseline gap-0.5 font-bold leading-none tracking-tight"
            style={{ fontSize: `${digitPx}px` }}
          >
            <span>
              {hourStr}:{minStr}
            </span>
            {config.showSeconds && (
              <span
                className="font-semibold opacity-80"
                style={{ fontSize: `${secPx}px` }}
              >
                :{secStr}
              </span>
            )}
            {dayPeriod && (
              <span
                className="ml-1.5 font-semibold uppercase tracking-wider opacity-75"
                style={{ fontSize: `${periodPx}px` }}
              >
                {dayPeriod}
              </span>
            )}
          </div>
          {config.showDate && (
            <div
              className="studio-text-shadow mt-1 flex items-center gap-2 opacity-75"
              style={{ fontSize: `${datePx}px` }}
            >
              <span>{dateLine}</span>
              {config.timeZone !== "local" && <span>· {config.label}</span>}
            </div>
          )}
        </div>
      )}

      {/* Subtle hover-only / mobile-friendly clock format & style actions */}
      {!filmMode && (
        <div
          className={`relative mt-1 flex flex-wrap items-center gap-1.5 transition-opacity ${
            showPrefs
              ? "opacity-100"
              : "md:opacity-0 md:group-hover/clk:opacity-100 focus-within:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={() =>
              onUpdate(config.id, {
                format: config.format === "12h" ? "24h" : "12h",
              })
            }
            className="rounded-full bg-black/35 px-2 py-0.5 text-[10px] font-medium hover:bg-black/55"
          >
            {config.format}
          </button>
          <button
            ref={optionsBtnRef}
            type="button"
            aria-expanded={showPrefs}
            onClick={togglePrefsMenu}
            className={`rounded-full px-2 py-0.5 text-[10px] transition-colors ${
              showPrefs
                ? "bg-[var(--st-accent)] font-semibold text-[var(--st-on-accent)]"
                : "bg-black/35 hover:bg-black/55"
            }`}
          >
            Options
          </button>
          {canRemove && (
            <button
              type="button"
              onClick={() => onRemove(config.id)}
              aria-label={`Delete ${config.label}`}
              className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/35 hover:bg-black/55"
            >
              <CloseIcon className="h-3 w-3" />
            </button>
          )}

          {showPrefs && (
            <div
              ref={prefsRef}
              role="dialog"
              aria-label="Clock display options"
              className={`studio-panel-solid absolute ${
                menuPlacement.upward ? "bottom-full mb-1.5" : "top-full mt-1.5"
              } ${
                menuPlacement.alignRight ? "right-0" : "left-0"
              } z-50 flex w-64 max-w-[calc(100vw-1rem)] flex-col gap-2.5 rounded-2xl p-3 text-[11px] shadow-2xl`}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span className="font-semibold text-[var(--st-ink)]">Clock Options</span>
                <button
                  type="button"
                  onClick={() => setShowPrefs(false)}
                  aria-label="Close clock options"
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium hover:bg-white/20"
                >
                  <span>Done</span>
                  <CloseIcon className="h-3 w-3" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1">
                {(["digital", "flip", "editorial", "analog"] as ClockVisualStyle[]).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdate(config.id, { style: st })}
                      className={`rounded-full px-2 py-0.5 capitalize ${
                        config.style === st
                          ? "bg-[var(--st-accent)] font-semibold text-[var(--st-on-accent)]"
                          : "bg-white/10 hover:bg-white/15"
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>

              <div className="flex items-center gap-3">
                <label className="flex cursor-pointer items-center gap-1">
                  <input
                    type="checkbox"
                    checked={config.showSeconds}
                    onChange={(e) =>
                      onUpdate(config.id, { showSeconds: e.target.checked })
                    }
                  />
                  Seconds
                </label>
                <label className="flex cursor-pointer items-center gap-1">
                  <input
                    type="checkbox"
                    checked={config.showDate}
                    onChange={(e) =>
                      onUpdate(config.id, { showDate: e.target.checked })
                    }
                  />
                  Date
                </label>
              </div>

              <select
                aria-label="Time zone"
                value={config.timeZone}
                onChange={(e) => {
                  const chosen = TIMEZONE_OPTIONS.find(
                    (t) => t.value === e.target.value
                  );
                  onUpdate(config.id, {
                    timeZone: e.target.value,
                    label: chosen?.label ?? config.label,
                  });
                }}
                className="w-full rounded-lg border border-[var(--st-border)] bg-black/45 px-2 py-1 text-[11px]"
              >
                {TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
