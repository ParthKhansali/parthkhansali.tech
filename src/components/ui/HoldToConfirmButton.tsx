"use client";

import React, { useEffect, useRef, useState } from "react";

interface HoldToConfirmButtonProps {
  idleLabel: string;
  holdingLabel?: string;
  confirmedLabel?: string;
  holdMs?: number;
  disabled?: boolean;
  busy?: boolean;
  className?: string;
  ariaLabel?: string;
  title?: string;
  onConfirm: () => void;
}

/**
 * Requires a deliberate press-and-hold (pointer or Space/Enter key) before firing
 * destructive or irreversible actions, cancelling cleanly with elastic rewind if released early.
 */
export function HoldToConfirmButton({
  idleLabel,
  holdingLabel = "Keep holding...",
  confirmedLabel = "Confirmed ✓",
  holdMs = 850,
  disabled = false,
  busy = false,
  className = "",
  ariaLabel,
  title = "Press and hold to confirm",
  onConfirm,
}: HoldToConfirmButtonProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [completed, setCompleted] = useState(false);

  const rafRef = useRef<number>(0);
  const startAtRef = useRef<number>(0);
  const firedRef = useRef(false);
  const doneTimerRef = useRef<number | null>(null);

  const cancelHold = () => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    setHolding(false);
    if (!firedRef.current) {
      setProgress(0);
    }
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      if (doneTimerRef.current) window.clearTimeout(doneTimerRef.current);
    };
  }, []);

  const beginHold = () => {
    if (disabled || busy || holding) return;
    firedRef.current = false;
    setCompleted(false);
    setHolding(true);
    startAtRef.current = performance.now();

    const step = (now: number) => {
      const pct = Math.min(1, (now - startAtRef.current) / Math.max(250, holdMs));
      setProgress(pct);
      if (pct >= 1) {
        firedRef.current = true;
        setHolding(false);
        setCompleted(true);
        onConfirm();
        doneTimerRef.current = window.setTimeout(() => {
          setCompleted(false);
          setProgress(0);
          firedRef.current = false;
        }, 1100);
        return;
      }
      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  };

  return (
    <button
      type="button"
      disabled={disabled || busy}
      aria-label={ariaLabel ?? `${idleLabel} (press and hold to confirm)`}
      title={title}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
        beginHold();
      }}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onPointerLeave={() => {
        if (holding) cancelHold();
      }}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          beginHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          cancelHold();
        }
      }}
      className={`kx-hold-btn kx-fitts-hit ${holding ? "is-holding" : ""} ${
        completed ? "is-confirmed kx-pulse-once" : ""
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className="kx-hold-btn__fill"
        style={{
          transform: `scaleX(${progress})`,
          transition: holding ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
      <span className="kx-hold-btn__label">
        {busy
          ? "Working..."
          : completed
          ? confirmedLabel
          : holding
          ? `${holdingLabel} ${Math.round(progress * 100)}%`
          : idleLabel}
      </span>
    </button>
  );
}
