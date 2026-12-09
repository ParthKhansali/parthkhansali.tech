"use client";

import type { AlignmentGuide, SpacingGuide } from "@/lib/studio/snappingEngine";

interface CanvasGuidesOverlayProps {
  guides: AlignmentGuide[];
  spacingGuides: SpacingGuide[];
}

export function CanvasGuidesOverlay({
  guides,
  spacingGuides,
}: CanvasGuidesOverlayProps) {
  if (guides.length === 0 && spacingGuides.length === 0) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      data-testid="snap-guides-overlay"
      className="pointer-events-none absolute inset-0 z-50 overflow-hidden"
    >
      {guides.map((g, idx) => {
        const isCenter = g.kind === "canvas-center";
        const isThird = g.kind === "third";
        const lineColor = isCenter
          ? "var(--st-accent)"
          : g.kind === "sibling"
          ? "#ff5ca8"
          : "rgba(255, 255, 255, 0.55)";

        if (g.axis === "x") {
          const height = Math.max(24, g.endPx - g.startPx);
          return (
            <div
              key={`gx-${idx}-${Math.round(g.positionPx)}`}
              data-guide-axis="x"
              data-guide-kind={g.kind}
              data-guide-pos={Math.round(g.positionPx)}
              style={{
                left: `${g.positionPx}px`,
                top: `${g.startPx}px`,
                height: `${height}px`,
                width: "1px",
                borderLeft: isThird
                  ? `1px dashed ${lineColor}`
                  : `1px solid ${lineColor}`,
                boxShadow: isCenter ? `0 0 8px ${lineColor}` : undefined,
                opacity: isThird ? 0.5 : 0.92,
              }}
              className="absolute -translate-x-1/2"
            />
          );
        }

        const width = Math.max(24, g.endPx - g.startPx);
        return (
          <div
            key={`gy-${idx}-${Math.round(g.positionPx)}`}
            data-guide-axis="y"
            data-guide-kind={g.kind}
            data-guide-pos={Math.round(g.positionPx)}
            style={{
              top: `${g.positionPx}px`,
              left: `${g.startPx}px`,
              width: `${width}px`,
              height: "1px",
              borderTop: isThird
                ? `1px dashed ${lineColor}`
                : `1px solid ${lineColor}`,
              boxShadow: isCenter ? `0 0 8px ${lineColor}` : undefined,
              opacity: isThird ? 0.5 : 0.92,
            }}
            className="absolute -translate-y-1/2"
          />
        );
      })}

      {spacingGuides.map((sg, idx) =>
        sg.segments.map((seg, segIdx) => {
          const span = Math.max(2, seg.toPx - seg.fromPx);
          if (sg.axis === "x") {
            return (
              <div
                key={`sx-${idx}-${segIdx}`}
                style={{
                  left: `${seg.fromPx}px`,
                  top: `${seg.crossPx}px`,
                  width: `${span}px`,
                }}
                className="absolute flex -translate-y-1/2 items-center justify-center"
              >
                <div className="h-[7px] w-[1px] bg-[#ff5ca8]" />
                <div className="h-[1px] flex-1 bg-[#ff5ca8]" />
                <span className="mx-1 rounded bg-[#ff5ca8] px-1 py-0 text-[9px] font-bold text-white shadow">
                  {sg.gapPx}px
                </span>
                <div className="h-[1px] flex-1 bg-[#ff5ca8]" />
                <div className="h-[7px] w-[1px] bg-[#ff5ca8]" />
              </div>
            );
          }
          return (
            <div
              key={`sy-${idx}-${segIdx}`}
              style={{
                top: `${seg.fromPx}px`,
                left: `${seg.crossPx}px`,
                height: `${span}px`,
              }}
              className="absolute flex -translate-x-1/2 flex-col items-center justify-center"
            >
              <div className="h-[1px] w-[7px] bg-[#ff5ca8]" />
              <div className="w-[1px] flex-1 bg-[#ff5ca8]" />
              <span className="my-0.5 rounded bg-[#ff5ca8] px-1 py-0 text-[9px] font-bold text-white shadow">
                {sg.gapPx}px
              </span>
              <div className="w-[1px] flex-1 bg-[#ff5ca8]" />
              <div className="h-[1px] w-[7px] bg-[#ff5ca8]" />
            </div>
          );
        })
      )}
    </div>
  );
}
