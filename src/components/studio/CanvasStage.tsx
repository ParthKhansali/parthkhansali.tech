"use client";

import { useEffect, useRef, useState } from "react";
import { CanvasWidget } from "@/components/studio/CanvasWidget";
import type { SizePreset, WidgetAppearance, WidgetLayoutItem } from "@/types/studio";

interface CanvasStageProps {
  widgets: WidgetLayoutItem[];
  filmMode: boolean;
  arrangeMode: boolean;
  snapToGrid: boolean;
  showReelsGuide: boolean;
  onUpdateWidget: (id: string, patch: Partial<WidgetLayoutItem>) => void;
  onUpdateWidgetAppearance: (id: string, patch: Partial<WidgetAppearance> | null) => void;
  onApplyAppearanceToAll: (appearance: WidgetAppearance) => void;
  onBringToFront: (id: string) => void;
  onSetPreset: (id: string, preset: SizePreset) => void;
  onDockWidget: (
    id: string,
    spot: "center" | "top-left" | "top-right" | "bottom-left" | "bottom-right"
  ) => void;
  onToggleSnap?: () => void;
  renderWidget: (widget: WidgetLayoutItem) => React.ReactNode;
}

export function CanvasStage({
  widgets,
  filmMode,
  arrangeMode,
  snapToGrid,
  showReelsGuide,
  onUpdateWidget,
  onUpdateWidgetAppearance,
  onApplyAppearanceToAll,
  onBringToFront,
  onSetPreset,
  onDockWidget,
  onToggleSnap,
  renderWidget,
}: CanvasStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 1280, height: 800 });
  const [anyDragging, setAnyDragging] = useState(false);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      setStageSize({
        width: el.clientWidth,
        height: el.clientHeight,
      });
    };
    update();

    if (typeof ResizeObserver !== "undefined") {
      const obs = new ResizeObserver(update);
      obs.observe(el);
      return () => obs.disconnect();
    }
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const visibleWidgets = widgets.filter((w) => w.visible);

  return (
    <section
      ref={stageRef}
      id="studio-canvas"
      aria-label="Interactive Pomodoro Study Studio"
      className={`relative z-10 min-h-[100svh] w-full overflow-x-clip px-3 pb-24 ${
        filmMode ? "pt-4 max-md:pt-2" : "pt-4 max-md:pt-14"
      } md:h-full md:overflow-clip max-md:flex max-md:flex-col max-md:gap-2`}
    >
      {/* Arrange Mode helper banner */}
      {arrangeMode && !filmMode && (
        <div className="pointer-events-none fixed left-1/2 top-4 z-40 hidden -translate-x-1/2 md:block">
          <div className="studio-pill-bar flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-medium text-white">
            <span>
              Drag anywhere on a widget to move · Corner or S/M/L to resize · Press{" "}
              <kbd className="font-mono text-[var(--st-accent)]">E</kbd> when done
            </span>
            {onToggleSnap && (
              <button
                type="button"
                onClick={onToggleSnap}
                className={`pointer-events-auto rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                  snapToGrid
                    ? "bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                    : "bg-white/12 text-white/80 hover:bg-white/20"
                }`}
              >
                {snapToGrid ? "Grid Snap: 16px" : "Snap: Free"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Subtle Snap Grid Guide while dragging */}
      {(anyDragging || arrangeMode) && snapToGrid && !filmMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(var(--st-accent) 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
        />
      )}

      {/* Toggleable 9:16 Instagram Reels / TikTok Framing Safe-Zone (Desktop guide) */}
      {showReelsGuide && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 hidden items-center justify-center md:flex"
        >
          <div
            className="relative aspect-[9/16] h-[90vh] max-h-[920px] rounded-[36px] border-2 border-dashed border-[var(--st-accent)]/60"
            style={{ boxShadow: "0 0 0 9999px rgba(0,0,0,0.34)" }}
          >
            <span className="absolute left-3 top-3 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-white">
              9:16 REELS SAFE ZONE
            </span>
          </div>
        </div>
      )}

      {visibleWidgets.map((widget) => {
        const isMobileStage = stageSize.width < 768;
        const innerMaxW = isMobileStage
          ? Math.max(220, stageSize.width - 56)
          : Math.max(140, stageSize.width - 16);
        const sizedWidget =
          widget.width > innerMaxW ? { ...widget, width: innerMaxW } : widget;

        return (
          <CanvasWidget
            key={widget.id}
            widget={widget}
            stageSize={stageSize}
            filmMode={filmMode}
            arrangeMode={arrangeMode}
            snapToGrid={snapToGrid}
            onUpdate={onUpdateWidget}
            onUpdateAppearance={onUpdateWidgetAppearance}
            onApplyAppearanceToAll={onApplyAppearanceToAll}
            onBringToFront={onBringToFront}
            onSetPreset={onSetPreset}
            onDock={onDockWidget}
            onDragStateChange={setAnyDragging}
          >
            {renderWidget(sizedWidget)}
          </CanvasWidget>
        );
      })}
    </section>
  );
}
