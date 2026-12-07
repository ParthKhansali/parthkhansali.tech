"use client";

import { useState } from "react";

interface NumericDraftInputProps {
  id?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  ariaLabel?: string;
  className?: string;
  onCommit: (next: number) => void;
}

/**
 * Allows free typing/backspacing of numbers (including clearing to "" and multi-digit entry)
 * without snapping back to a fallback value mid-keystroke.
 */
export function NumericDraftInput({
  id,
  value,
  min,
  max,
  step = 1,
  ariaLabel,
  className = "",
  onCommit,
}: NumericDraftInputProps) {
  const [editingValue, setEditingValue] = useState<string | null>(null);

  const commitIfValid = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === "") return;
    const parsed = Math.round(Number(trimmed));
    if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
      onCommit(parsed);
    }
  };

  const finalizeDraft = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed !== "") {
      const parsed = Math.round(Number(trimmed));
      if (Number.isFinite(parsed)) {
        onCommit(Math.max(min, Math.min(max, parsed)));
      }
    }
    setEditingValue(null);
  };

  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      step={step}
      aria-label={ariaLabel}
      value={editingValue ?? String(value)}
      onFocus={() => setEditingValue(String(value))}
      onChange={(e) => {
        const nextRaw = e.target.value;
        setEditingValue(nextRaw);
        commitIfValid(nextRaw);
      }}
      onBlur={() => finalizeDraft(editingValue ?? String(value))}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          finalizeDraft(editingValue ?? String(value));
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
}
