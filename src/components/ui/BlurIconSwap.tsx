"use client";

import React from "react";

interface BlurIconSwapProps {
  active: boolean;
  activeIcon: React.ReactNode;
  inactiveIcon: React.ReactNode;
  className?: string;
}

/**
 * Crossfades between two icon states with a subtle blur and scale transition
 * rather than an abrupt conditional frame cut.
 */
export function BlurIconSwap({
  active,
  activeIcon,
  inactiveIcon,
  className = "",
}: BlurIconSwapProps) {
  return (
    <span className={`kx-icon-swap ${className}`} aria-hidden="true">
      <span className={`kx-icon-layer ${active ? "is-visible" : "is-hidden"}`}>
        {activeIcon}
      </span>
      <span className={`kx-icon-layer ${!active ? "is-visible" : "is-hidden"}`}>
        {inactiveIcon}
      </span>
    </span>
  );
}
