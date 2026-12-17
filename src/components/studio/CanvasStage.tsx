"use client";

import { useEffect, useRef, useState } from "react";
import { CanvasGuidesOverlay } from "@/components/studio/CanvasGuidesOverlay";
import { CanvasWidget } from "@/components/studio/CanvasWidget";
import {
  PlusIcon,
  RedoIcon,
  UndoIcon,
} from "@/components/studio/StudyIcons";
import { WidgetAddMenu } from "@/components/studio/WidgetAddMenu";
import {
  hasOffscreenWidgets,
  isMobileStage,
  normalizedCenterToPixels,
  type StageDimensions,
} from "@/lib/studio/canvasCoords";
import type { AlignmentGuide, SpacingGuide } from "@/lib/studio/snappingEngine";
import type {
  HydrationState,
  SizePreset,
  WidgetAppearance,
  WidgetLayoutItem,
} from "@/types/studio";

// A browser can keep focus on the body or a timer button after the user
// scrolls to the guide. Don't intercept guide controls or page scrolling.
export function isStudioShortcut(event: KeyboardEvent): boolean {
  const target = event.target;
  if (event.defaultPrevented || event.isComposing || !(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target.closest("input, textarea, select")) return false;
  if (target !== document.body && target !== document.documentElement && !target.closest(".studio-root")) {
    return false;
  }
  if (event.code === "Space" && target.closest("button, summary, a[href], [role=button]")) return false;
  const canvas = document.getElementById("studio-canvas");
  return Boolean(canvas && canvas.getBoundingClientRect().bottom > 0);
}

interface CanvasStageProps {
  widgets: WidgetLayoutItem[];
  filmMode: boolean;
  arrangeMode: boolean;
  smartSnap: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onPushUndoSnapshot: () => void;
  onStageSizeChange?: (stage: StageDimensions) => void;
  onAddBlueprint: (templateId: string, stage: StageDimensions) => void;
  onDuplicateWidget: (id: string, stage: StageDimensions) => void;
  onDeleteWidget: (id: string) => void;
  onUpdateWidget: (
    id: string,
    patch: Partial<WidgetLayoutItem>,
    stage?: StageDimensions
  ) => void;
  onRenameWidget: (id: string, title: string) => void;
  onUpdateWidgetAppearance: (id: string, patch: Partial<WidgetAppearance> | null) => void;
  onApplyAppearanceToAll: (appearance: WidgetAppearance) => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onSetPreset: (id: string, preset: SizePreset, stage?: StageDimensions) => void;
  onDockWidget: (
    id: string,
    spot: "center" | "top-left" | "top-right" | "bottom-left" | "bottom-right",
    stage?: StageDimensions
  ) => void;
  onRecoverOffscreen: (stage: StageDimensions) => void;
  onToggleSnap: () => void;
  onExitArrange: () => void;
  hydration?: HydrationState;
  onUpdateHydrationSettings?: (patch: Partial<HydrationState>) => void;
  onOpenHydrationSettings?: () => void;
  renderWidget: (widget: WidgetLayoutItem, stage: StageDimensions) => React.ReactNode;
}

export function CanvasStage({
  widgets,
  filmMode,
  arrangeMode,
  smartSnap,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onPushUndoSnapshot,
  onStageSizeChange,
  onAddBlueprint,
  onDuplicateWidget,
  onDeleteWidget,
  onUpdateWidget,
  onRenameWidget,
  onUpdateWidgetAppearance,
  onApplyAppearanceToAll,
  onBringToFront,
  onSendToBack,
  onSetPreset,
  onDockWidget,
  onRecoverOffscreen,
  onToggleSnap,
  onExitArrange,
  hydration,
  onUpdateHydrationSettings,
  onOpenHydrationSettings,
  renderWidget,
}: CanvasStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const addMenuRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState<StageDimensions>({
    width: 1280,
    height: 800,
  });
  const [anyDragging, setAnyDragging] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [guides, setGuides] = useState<AlignmentGuide[]>([]);
  const [spacingGuides, setSpacingGuides] = useState<SpacingGuide[]>([]);

  const onStageSizeChangeRef = useRef(onStageSizeChange);
  useEffect(() => {
    onStageSizeChangeRef.current = onStageSizeChange;
  }, [onStageSizeChange]);

  useEffect(() => {
    onStageSizeChangeRef.current?.(stageSize);
  }, [stageSize]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    let rafId = 0;
    const measureNow = () => {
      const rect = el.getBoundingClientRect();
      const w = rect.width || el.clientWidth;
      const h = rect.height || el.clientHeight;
      if (w < 1 || h < 1) return;
      setStageSize((prev) => {
        if (Math.abs(prev.width - w) < 0.25 && Math.abs(prev.height - h) < 0.25) {
          return prev;
        }
        return { width: w, height: h };
      });
    };

    const scheduleMeasure = () => {
      measureNow();
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(measureNow);
    };

    scheduleMeasure();

    let obs: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      obs = new ResizeObserver(scheduleMeasure);
      obs.observe(el);
    }

    const vv = window.visualViewport;
    window.addEventListener("resize", scheduleMeasure);
    document.addEventListener("fullscreenchange", scheduleMeasure);
    document.addEventListener("webkitfullscreenchange", scheduleMeasure);
    vv?.addEventListener("resize", scheduleMeasure);

    return () => {
      window.cancelAnimationFrame(rafId);
      obs?.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
      document.removeEventListener("fullscreenchange", scheduleMeasure);
      document.removeEventListener("webkitfullscreenchange", scheduleMeasure);
      vv?.removeEventListener("resize", scheduleMeasure);
    };
  }, []);

  // Clear temporary snap guides & selection once when leaving Arrange Mode
  useEffect(() => {
    if (arrangeMode) return;
    queueMicrotask(() => {
      setGuides((prev) => (prev.length > 0 ? [] : prev));
      setSpacingGuides((prev) => (prev.length > 0 ? [] : prev));
      setSelectedId((prev) => (prev !== null ? null : prev));
      setAddOpen((prev) => (prev ? false : prev));
    });
  }, [arrangeMode]);

  useEffect(() => {
    if (!arrangeMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" && !((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z")) return;
      if (!isStudioShortcut(e)) return;

      if (e.key === "Escape") {
        if (addOpen) {
          setAddOpen(false);
        } else if (selectedId) {
          setSelectedId(null);
        } else {
          onExitArrange();
        }
      } else {
        e.preventDefault();
        if (e.shiftKey) onRedo();
        else onUndo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [arrangeMode, addOpen, selectedId, onExitArrange, onUndo, onRedo]);

  // Close Add Widget popover on outside click
  useEffect(() => {
    if (!addOpen) return;
    const onDown = (e: PointerEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setAddOpen(false);
      }
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [addOpen]);

  const mobileStage = isMobileStage(stageSize);
  const offscreenDetected = hasOffscreenWidgets(widgets, stageSize);

  const visibleWidgets = widgets.filter((w) => {
    const box = normalizedCenterToPixels(w, stageSize);
    return box.visible;
  });

  return (
    <section
      ref={stageRef}
      id="studio-canvas"
      aria-label="Interactive Pomodoro Study Studio"
      onPointerDown={(e) => {
        if (e.target === stageRef.current && arrangeMode) {
          setSelectedId(null);
        }
      }}
      className="relative z-20 h-full w-full overflow-hidden select-none"
    >
      {/* Responsive Arrange Mode Toolbar (Desktop, Tablet & Mobile) */}
      {arrangeMode && !filmMode && (
        <div
          ref={addMenuRef}
          className="pointer-events-none fixed left-1/2 top-14 z-50 flex max-w-[calc(100vw-1rem)] -translate-x-1/2 flex-col items-center gap-2 sm:top-3"
        >
          <div className="studio-pill-bar pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-2xl px-2 py-1 text-[11px] font-medium text-white shadow-2xl sm:rounded-full sm:px-3">
            <button
              type="button"
              onClick={() => setAddOpen((o) => !o)}
              className="inline-flex h-7 items-center gap-1 rounded-full bg-[var(--st-accent)] px-2.5 text-[11px] font-semibold text-[var(--st-on-accent)]"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>Add Widget</span>
            </button>

            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              aria-label="Undo layout change"
              title="Undo (Ctrl/Cmd+Z)"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35"
            >
              <UndoIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              aria-label="Redo layout change"
              title="Redo (Ctrl/Cmd+Shift+Z)"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-35"
            >
              <RedoIcon className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onToggleSnap}
              title={
                mobileStage
                  ? "Toggle Canva smart alignment snapping"
                  : "Toggle smart snapping (hold Alt while dragging to bypass)"
              }
              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                smartSnap
                  ? "bg-white/20 text-[var(--st-accent)]"
                  : "bg-white/10 text-white/75 hover:bg-white/15"
              }`}
            >
              {smartSnap ? "Smart Snap: On" : "Snap: Free"}
            </button>

            {offscreenDetected && (
              <button
                type="button"
                onClick={() => onRecoverOffscreen(stageSize)}
                className="rounded-full bg-amber-400/20 px-2.5 py-1 text-[10px] font-semibold text-amber-200 hover:bg-amber-400/30"
              >
                Recover Off-Screen
              </button>
            )}

            <button
              type="button"
              onClick={onExitArrange}
              className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold hover:bg-white/25"
            >
              Done
            </button>
          </div>

          {addOpen && (
            <div className="pointer-events-auto">
              <WidgetAddMenu
                widgets={widgets}
                onAddBlueprint={(templateId) => {
                  const createdId = undefined;
                  void createdId;
                  onAddBlueprint(templateId, stageSize);
                }}
                onClose={() => setAddOpen(false)}
              />
            </div>
          )}
        </div>
      )}

      {/* Canva-Style Smart Alignment & Equal-Spacing Guides (active drag only) */}
      {anyDragging && (
        <CanvasGuidesOverlay guides={guides} spacingGuides={spacingGuides} />
      )}

      {visibleWidgets.map((widget) => {
        const rendered = normalizedCenterToPixels(widget, stageSize);
        const sizedWidget: WidgetLayoutItem = {
          ...widget,
          width: rendered.width,
          height: rendered.height,
        };

        return (
          <CanvasWidget
            key={widget.id}
            widget={widget}
            allWidgets={widgets}
            stageSize={stageSize}
            filmMode={filmMode}
            arrangeMode={arrangeMode}
            smartSnap={smartSnap}
            selected={selectedId === widget.id}
            onSelect={setSelectedId}
            onPushUndoSnapshot={onPushUndoSnapshot}
            onUpdate={onUpdateWidget}
            onRename={onRenameWidget}
            onDuplicate={(id) => onDuplicateWidget(id, stageSize)}
            onDelete={onDeleteWidget}
            onUpdateAppearance={onUpdateWidgetAppearance}
            onApplyAppearanceToAll={onApplyAppearanceToAll}
            onBringToFront={onBringToFront}
            onSendToBack={onSendToBack}
            onSetPreset={onSetPreset}
            onDock={onDockWidget}
            hydration={hydration}
            onUpdateHydrationSettings={onUpdateHydrationSettings}
            onOpenHydrationSettings={onOpenHydrationSettings}
            onDragStateChange={(d) => {
              setAnyDragging(d);
              if (!d) {
                setGuides([]);
                setSpacingGuides([]);
              }
            }}
            onSnapGuidesChange={(g, sg) => {
              setGuides(g);
              setSpacingGuides(sg);
            }}
          >
            {renderWidget(sizedWidget, stageSize)}
          </CanvasWidget>
        );
      })}
    </section>
  );
}
