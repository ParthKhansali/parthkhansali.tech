"use client";

import React, { useEffect, useRef, useState } from "react";

interface ActionProgressButtonProps {
  idleContent: React.ReactNode;
  workingContent?: React.ReactNode;
  doneContent?: React.ReactNode;
  disabled?: boolean;
  onAction: () => Promise<boolean | void> | boolean | void;
  className?: string;
  ariaLabel?: string;
  title?: string;
  doneDurationMs?: number;
}

/**
 * Implements inline "button to progress" + "pulse to confirm": synchronously shows
 * a subtle progress spinner within <50ms, morphs to confirmed state on success,
 * and preserves neighbor stability.
 */
export function ActionProgressButton({
  idleContent,
  workingContent = "Working...",
  doneContent = "Saved ✓",
  disabled = false,
  onAction,
  className = "",
  ariaLabel,
  title,
  doneDurationMs = 1600,
}: ActionProgressButtonProps) {
  const [phase, setPhase] = useState<"idle" | "working" | "done">("idle");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async () => {
    if (disabled || phase === "working") return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setPhase("working");
    try {
      const result = await onAction();
      if (result === false) {
        setPhase("idle");
        return;
      }
      setPhase("done");
      timerRef.current = window.setTimeout(() => {
        setPhase("idle");
      }, doneDurationMs);
    } catch {
      setPhase("idle");
    }
  };

  return (
    <button
      type="button"
      disabled={disabled || phase === "working"}
      onClick={() => void handleClick()}
      aria-label={ariaLabel}
      aria-busy={phase === "working"}
      title={title}
      data-magnetic="4"
      className={`kx-progress-btn ${phase === "working" ? "is-working" : ""} ${
        phase === "done" ? "is-done kx-pulse-once" : ""
      } ${className}`}
    >
      {phase === "working" && (
        <span aria-hidden="true" className="kx-spinner" />
      )}
      <span className="kx-progress-btn__content">
        {phase === "working"
          ? workingContent
          : phase === "done"
          ? doneContent
          : idleContent}
      </span>
    </button>
  );
}
