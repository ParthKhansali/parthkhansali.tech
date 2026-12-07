"use client";

import { useState } from "react";

interface FlipCardProps {
  value: string;
  label?: string;
  cardSize?: number;
}

/**
 * Authentic 3D mechanical split-flap tile.
 * Uses keyed mount-time CSS keyframes whenever `value` changes so top leaf folds
 * from 0deg -> -90deg and bottom leaf unfolds +90deg -> 0deg over the center seam.
 */
export function FlipCard({ value, label, cardSize = 88 }: FlipCardProps) {
  const [pair, setPair] = useState({ curr: value, prev: value, flipId: 0 });

  if (value !== pair.curr) {
    setPair({
      curr: value,
      prev: pair.curr,
      flipId: pair.flipId + 1,
    });
  }

  const cardWidth = Math.max(44, Math.round(cardSize));
  const cardHeight = Math.round(cardWidth * 1.12);
  const fontSize = Math.max(22, Math.round(cardWidth * 0.5));
  const radiusPx = Math.max(8, Math.round(cardWidth * 0.14));

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        className="studio-flip-card studio-digit select-none"
        data-flip-id={pair.flipId}
        style={{
          width: `${cardWidth}px`,
          height: `${cardHeight}px`,
          fontSize: `${fontSize}px`,
          borderRadius: `${radiusPx}px`,
        }}
      >
        {/* 1. Static Top Half: reveals incoming digit underneath */}
        <div
          className="studio-flip-half studio-flip-half-top"
          style={{ borderRadius: `${radiusPx}px ${radiusPx}px 0 0` }}
        >
          <span className="studio-flip-glyph studio-flip-glyph-top">
            {pair.curr}
          </span>
        </div>

        {/* 2. Static Bottom Half: holds outgoing digit until bottom flap lands */}
        <div
          className="studio-flip-half studio-flip-half-bottom"
          style={{ borderRadius: `0 0 ${radiusPx}px ${radiusPx}px` }}
        >
          <span className="studio-flip-glyph studio-flip-glyph-bottom">
            {pair.flipId === 0 ? pair.curr : pair.prev}
          </span>
        </div>

        {/* 3. Folding Top Flap (0deg -> -90deg) */}
        {pair.flipId > 0 && (
          <div
            key={`top-${pair.flipId}`}
            className="studio-flip-half studio-flip-flap studio-flip-flap-top"
            style={{ borderRadius: `${radiusPx}px ${radiusPx}px 0 0` }}
          >
            <span className="studio-flip-glyph studio-flip-glyph-top">
              {pair.prev}
            </span>
          </div>
        )}

        {/* 4. Unfolding Bottom Flap (+90deg -> 0deg) */}
        {pair.flipId > 0 && (
          <div
            key={`bot-${pair.flipId}`}
            className="studio-flip-half studio-flip-flap studio-flip-flap-bottom"
            style={{ borderRadius: `0 0 ${radiusPx}px ${radiusPx}px` }}
          >
            <span className="studio-flip-glyph studio-flip-glyph-bottom">
              {pair.curr}
            </span>
          </div>
        )}

        {/* Center mechanical split crease & subtle side pins */}
        <span aria-hidden="true" className="studio-flip-crease" />
        <span aria-hidden="true" className="studio-flip-pin studio-flip-pin-l" />
        <span aria-hidden="true" className="studio-flip-pin studio-flip-pin-r" />
      </div>

      {label && (
        <span className="text-[10px] font-medium tracking-[0.18em] opacity-70">
          {label}
        </span>
      )}
    </div>
  );
}
