"use client";

import React, { useId, useState } from "react";

interface LiquidHeartButtonProps {
  liked: boolean;
  count?: number;
  label?: string;
  onToggle: () => void;
  className?: string;
  size?: number;
  fillColor?: string;
}

/**
 * Tactile liquid-filling heart reaction control: animates a clipped fluid wave
 * rising inside the heart path with spring bounce and an outward confirm pulse.
 */
export function LiquidHeartButton({
  liked,
  count,
  label,
  onToggle,
  className = "",
  size = 16,
  fillColor = "var(--accent, #00ef4e)",
}: LiquidHeartButtonProps) {
  const clipId = useId().replace(/:/g, "");
  const [pulseKey, setPulseKey] = useState(0);

  const handleClick = () => {
    if (!liked) {
      setPulseKey((k) => k + 1);
    }
    onToggle();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={liked}
      aria-label={label ?? (liked ? `Unlike (${count ?? 0})` : `Like (${count ?? 0})`)}
      className={`kx-liquid-heart-btn kx-fitts-hit ${liked ? "is-liked" : ""} ${className}`}
    >
      {pulseKey > 0 && liked && (
        <span key={pulseKey} aria-hidden="true" className="kx-pulse-ring" />
      )}
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        className={`kx-liquid-heart-svg ${liked ? "is-liked" : ""}`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={`${clipId}-heart`}>
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId}-heart)`}>
          <path
            d="M 0 10 Q 6 7.5 12 10 T 24 10 L 24 26 L 0 26 Z"
            fill={fillColor}
            className="kx-liquid-heart-wave"
            style={{
              transform: liked ? "translateY(-8px)" : "translateY(14px)",
            }}
          />
        </g>
        <path
          d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
          fill="none"
          stroke={liked ? fillColor : "currentColor"}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {typeof count === "number" && (
        <span className="kx-liquid-heart-count">{count}</span>
      )}
    </button>
  );
}
