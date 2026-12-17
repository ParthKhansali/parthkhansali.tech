"use client";

import { useEffect, useRef, useState } from "react";
import { createVelocityTracker } from "@/lib/kinetic";
import {
  CloseIcon,
  CopyIcon,
  DragHandleIcon,
  LockIcon,
  PaletteIcon,
  PencilIcon,
  ResizeGripIcon,
  TrashIcon,
  UnlockIcon,
} from "@/components/studio/StudyIcons";
import { FloatingSettingPopover } from "@/components/studio/FloatingSettingPopover";
import { WidgetAppearanceEditor } from "@/components/studio/WidgetAppearanceEditor";
import {
  clampRenderedBox,
  getWidgetMinDimensions,
  isMobileStage,
  normalizedCenterToPixels,
  pixelsToNormalizedCenter,
  type StageDimensions,
} from "@/lib/studio/canvasCoords";
import {
  computeSmartSnap,
  ZERO_INSETS,
  type AlignmentGuide,
  type SnapSessionState,
  type SnapTargetBox,
  type SpacingGuide,
  type VisibleInsets,
} from "@/lib/studio/snappingEngine";
import {
  hexToRgba,
  isCardDefaultKind,
  isLightSurfaceHex,
  resolveWidgetAppearance,
  WIDGET_RADIUS_PX,
} from "@/lib/studio/widgetAppearance";
import type {
  HydrationState,
  SizePreset,
  WidgetAppearance,
  WidgetLayoutItem,
} from "@/types/studio";

interface CanvasWidgetProps {
  widget: WidgetLayoutItem;
  allWidgets: WidgetLayoutItem[];
  stageSize: StageDimensions;
  filmMode: boolean;
  arrangeMode: boolean;
  smartSnap: boolean;
  selected: boolean;
  onSelect: (id: string) => void;
  onPushUndoSnapshot: () => void;
  onUpdate: (
    id: string,
    patch: Partial<WidgetLayoutItem>,
    stage?: StageDimensions
  ) => void;
  onRename: (id: string, title: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateAppearance: (id: string, patch: Partial<WidgetAppearance> | null) => void;
  onApplyAppearanceToAll: (appearance: WidgetAppearance) => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onSetPreset: (id: string, preset: SizePreset, stage?: StageDimensions) => void;
  onDock: (
    id: string,
    spot: "center" | "top-left" | "top-right" | "bottom-left" | "bottom-right",
    stage?: StageDimensions
  ) => void;
  onDragStateChange: (dragging: boolean) => void;
  onSnapGuidesChange: (guides: AlignmentGuide[], spacing: SpacingGuide[]) => void;
  hydration?: HydrationState;
  onUpdateHydrationSettings?: (patch: Partial<HydrationState>) => void;
  onOpenHydrationSettings?: () => void;
  children: React.ReactNode;
}

function measureVisualInsets(el: HTMLElement | null): VisibleInsets {
  if (!el) return ZERO_INSETS;
  const visual = el.querySelector<HTMLElement>('[data-widget-visual="true"]');
  if (!visual) return ZERO_INSETS;
  const outerRect = el.getBoundingClientRect();
  const visRect = visual.getBoundingClientRect();
  if (outerRect.width < 10 || outerRect.height < 10 || visRect.width < 10) {
    return ZERO_INSETS;
  }
  return {
    left: Math.max(0, Math.min(outerRect.width * 0.45, visRect.left - outerRect.left)),
    top: Math.max(0, Math.min(outerRect.height * 0.45, visRect.top - outerRect.top)),
    right: Math.max(0, Math.min(outerRect.width * 0.45, outerRect.right - visRect.right)),
    bottom: Math.max(0, Math.min(outerRect.height * 0.45, outerRect.bottom - visRect.bottom)),
  };
}

function measureStageSiblingBoxes(
  allWidgets: WidgetLayoutItem[],
  excludeId: string,
  stage: StageDimensions
): SnapTargetBox[] {
  const stageEl = document.getElementById("studio-canvas");
  const stageRect = stageEl?.getBoundingClientRect();
  const result: SnapTargetBox[] = [];

  for (const sib of allWidgets) {
    if (sib.id === excludeId) continue;
    const box = normalizedCenterToPixels(sib, stage);
    if (!box.visible) continue;

    let insets = ZERO_INSETS;
    if (stageEl && stageRect) {
      const sibEl = stageEl.querySelector<HTMLElement>(
        `[data-widget-id="${CSS.escape(sib.id)}"]`
      );
      if (sibEl) {
        insets = measureVisualInsets(sibEl);
      }
    }

    result.push({
      id: sib.id,
      left: box.left,
      top: box.top,
      width: box.width,
      height: box.height,
      insets,
    });
  }
  return result;
}

export function CanvasWidget({
  widget,
  allWidgets,
  stageSize,
  filmMode,
  arrangeMode,
  smartSnap,
  selected,
  onSelect,
  onPushUndoSnapshot,
  onUpdate,
  onRename,
  onDuplicate,
  onDelete,
  onUpdateAppearance,
  onApplyAppearanceToAll,
  onBringToFront,
  onSendToBack,
  onSetPreset,
  onDock,
  onDragStateChange,
  onSnapGuidesChange,
  hydration,
  onUpdateHydrationSettings,
  onOpenHydrationSettings,
  children,
}: CanvasWidgetProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const dragHandleRef = useRef<HTMLButtonElement | null>(null);
  const resizeHandleRef = useRef<HTMLButtonElement | null>(null);
  const styleBtnRef = useRef<HTMLButtonElement | null>(null);
  const alignBtnRef = useRef<HTMLButtonElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [dragTiltDeg, setDragTiltDeg] = useState(0);
  const velTrackerRef = useRef(createVelocityTracker(2.5));
  const [menuOpen, setMenuOpen] = useState(false);
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(widget.title);

  const snapSessionRef = useRef<SnapSessionState>({ lockX: null, lockY: null });
  const dragCacheRef = useRef<{
    startX: number;
    startY: number;
    initLeftPx: number;
    initTopPx: number;
    width: number;
    height: number;
    insets: VisibleInsets;
    siblings: SnapTargetBox[];
  }>({
    startX: 0,
    startY: 0,
    initLeftPx: 0,
    initTopPx: 0,
    width: 300,
    height: 300,
    insets: ZERO_INSETS,
    siblings: [],
  });

  const surfaceDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    initLeftPx: number;
    initTopPx: number;
    width: number;
    height: number;
    insets: VisibleInsets;
    siblings: SnapTargetBox[];
    active: boolean;
  } | null>(null);

  const suppressNextClickRef = useRef(false);
  const [dragLockedBelow, setDragLockedBelow] = useState<boolean | null>(null);

  const resizeOriginRef = useRef<{
    startX: number;
    startY: number;
    initW: number;
    initH: number;
    initLeft: number;
    initTop: number;
    pushedUndo: boolean;
  }>({
    startX: 0,
    startY: 0,
    initW: 300,
    initH: 300,
    initLeft: 0,
    initTop: 0,
    pushedUndo: false,
  });

  const stage: StageDimensions = {
    width: Math.max(300, stageSize.width),
    height: Math.max(360, stageSize.height),
  };
  const mobileStage = isMobileStage(stage);
  const renderedBox = normalizedCenterToPixels(widget, stage);
  const { left: leftPx, top: topPx, width: clampedWidth, height: clampedHeight } = renderedBox;

  useEffect(() => {
    if (!editingTitle) return;
    const handleOutsideDown = (e: PointerEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest('[data-floating-popover="true"]')) return;
      if (sectionRef.current && !sectionRef.current.contains(e.target as Node)) {
        onRename(widget.id, titleDraft);
        setEditingTitle(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEditingTitle(false);
      }
    };
    window.addEventListener("pointerdown", handleOutsideDown, true);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("pointerdown", handleOutsideDown, true);
      window.removeEventListener("keydown", handleKey);
    };
  }, [editingTitle, onRename, widget.id, titleDraft]);

  const applyDragPosition = (
    dx: number,
    dy: number,
    baseL: number,
    baseT: number,
    boxW: number,
    boxH: number,
    insets: VisibleInsets,
    siblings: SnapTargetBox[],
    bypassSnap: boolean
  ) => {
    const rawLeft = baseL + dx;
    const rawTop = baseT + dy;

    const snap = computeSmartSnap({
      draggedBox: {
        id: widget.id,
        left: rawLeft,
        top: rawTop,
        width: boxW,
        height: boxH,
        insets,
      },
      rawLeft,
      rawTop,
      siblings,
      stage,
      enabled: smartSnap,
      bypassSnap,
      sessionState: snapSessionRef.current,
    });
    snapSessionRef.current = snap.nextState;
    onSnapGuidesChange(snap.guides, snap.spacingGuides);

    const clamped = clampRenderedBox(snap.left, snap.top, boxW, boxH, stage);
    const norm = pixelsToNormalizedCenter(clamped.left, clamped.top, boxW, boxH, stage);
    onUpdate(widget.id, { x: norm.x, y: norm.y }, stage);
  };

  const beginDragSession = (clientX: number, clientY: number) => {
    onPushUndoSnapshot();
    velTrackerRef.current.reset();
    velTrackerRef.current.sample(clientX);
    setDragTiltDeg(0);
    snapSessionRef.current = { lockX: null, lockY: null };
    const insets = measureVisualInsets(sectionRef.current);
    const siblings = measureStageSiblingBoxes(allWidgets, widget.id, stage);
    const nextLockedBelow = topPx < 44;
    setDragLockedBelow(nextLockedBelow);
    dragCacheRef.current = {
      startX: clientX,
      startY: clientY,
      initLeftPx: leftPx,
      initTopPx: topPx,
      width: clampedWidth,
      height: clampedHeight,
      insets,
      siblings,
    };
  };

  const endDragSession = () => {
    setDragging(false);
    setDragTiltDeg(0);
    velTrackerRef.current.reset();
    setDragLockedBelow(null);
    snapSessionRef.current = { lockX: null, lockY: null };
    onDragStateChange(false);
    onSnapGuidesChange([], []);
  };

  const handleDragDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    onBringToFront(widget.id);
    onSelect(widget.id);
    if (widget.locked || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    beginDragSession(e.clientX, e.clientY);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    setDragging(true);
    onDragStateChange(true);
  };

  const handleDragMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    setDragTiltDeg(velTrackerRef.current.sample(e.clientX));
    const c = dragCacheRef.current;
    applyDragPosition(
      e.clientX - c.startX,
      e.clientY - c.startY,
      c.initLeftPx,
      c.initTopPx,
      c.width,
      c.height,
      c.insets,
      c.siblings,
      e.altKey
    );
  };

  const handleSurfacePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    onBringToFront(widget.id);
    if (!showArrangeChrome) return;
    onSelect(widget.id);
    if (widget.locked || (e.pointerType === "mouse" && e.button !== 0)) return;
    const targetEl = e.target as HTMLElement | null;
    if (
      targetEl?.closest(
        '[data-arrange-chrome="true"], [data-no-widget-drag="true"], input, select, textarea, [role="dialog"], [role="menu"], .studio-resize-handle'
      )
    ) {
      return;
    }
    const insets = measureVisualInsets(sectionRef.current);
    const siblings = measureStageSiblingBoxes(allWidgets, widget.id, stage);
    surfaceDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      initLeftPx: leftPx,
      initTopPx: topPx,
      width: clampedWidth,
      height: clampedHeight,
      insets,
      siblings,
      active: false,
    };
  };

  const handleSurfacePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const pending = surfaceDragRef.current;
    if (!pending || pending.pointerId !== e.pointerId) return;
    const dx = e.clientX - pending.startX;
    const dy = e.clientY - pending.startY;
    if (!pending.active) {
      if (Math.hypot(dx, dy) < 5) return;
      pending.active = true;
      suppressNextClickRef.current = true;
      velTrackerRef.current.reset();
      velTrackerRef.current.sample(e.clientX);
      onPushUndoSnapshot();
      snapSessionRef.current = { lockX: null, lockY: null };
      setDragLockedBelow(pending.initTopPx < 44);
      setDragging(true);
      onDragStateChange(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
    }
    setDragTiltDeg(velTrackerRef.current.sample(e.clientX));
    applyDragPosition(
      dx,
      dy,
      pending.initLeftPx,
      pending.initTopPx,
      pending.width,
      pending.height,
      pending.insets,
      pending.siblings,
      e.altKey
    );
  };

  const handleSurfacePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const pending = surfaceDragRef.current;
    if (!pending || pending.pointerId !== e.pointerId) return;
    if (pending.active) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {}
      endDragSession();
    }
    surfaceDragRef.current = null;
  };

  const handleDragKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (widget.locked || editingTitle) return;
    const stepPx = e.shiftKey ? 16 : 4;
    let dxPx = 0;
    let dyPx = 0;
    if (e.key === "ArrowLeft") dxPx = -stepPx;
    else if (e.key === "ArrowRight") dxPx = stepPx;
    else if (e.key === "ArrowUp") dyPx = -stepPx;
    else if (e.key === "ArrowDown") dyPx = stepPx;
    else return;

    e.preventDefault();
    onPushUndoSnapshot();
    const clamped = clampRenderedBox(
      leftPx + dxPx,
      topPx + dyPx,
      clampedWidth,
      clampedHeight,
      stage
    );
    const norm = pixelsToNormalizedCenter(
      clamped.left,
      clamped.top,
      clampedWidth,
      clampedHeight,
      stage
    );
    onUpdate(widget.id, { x: norm.x, y: norm.y }, stage);
  };

  const handleResizeDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    onBringToFront(widget.id);
    onSelect(widget.id);
    if (widget.locked || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    resizeOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initW: clampedWidth,
      initH: clampedHeight,
      initLeft: leftPx,
      initTop: topPx,
      pushedUndo: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    setResizing(true);
  };

  const handleResizeMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = resizeOriginRef.current;
    if (!r.pushedUndo) {
      r.pushedUndo = true;
      onPushUndoSnapshot();
    }
    const dx = e.clientX - r.startX;
    const dy = e.clientY - r.startY;
    const { minW, minH } = getWidgetMinDimensions(widget.kind);
    const maxW = Math.max(minW, stage.width - 16);
    const maxH = Math.max(minH, stage.height - 16);

    const nextW = Math.max(minW, Math.min(maxW, Math.round(r.initW + dx)));
    const nextH = Math.max(minH, Math.min(maxH, Math.round(r.initH + dy)));
    const clamped = clampRenderedBox(r.initLeft, r.initTop, nextW, nextH, stage);
    const norm = pixelsToNormalizedCenter(clamped.left, clamped.top, nextW, nextH, stage);

    onUpdate(
      widget.id,
      {
        x: norm.x,
        y: norm.y,
        width: nextW,
        height: nextH,
        sizePreset: "custom",
      },
      stage
    );
  };

  const handleResizeEnd = () => {
    setResizing(false);
  };

  const isUtilityCard = isCardDefaultKind(widget.kind);
  const showArrangeChrome = arrangeMode && !filmMode;
  const showCardTitleHeader =
    !filmMode &&
    ((isUtilityCard && widget.showTitle !== false) || widget.showTitle === true);

  const appearance = resolveWidgetAppearance(widget);
  const isPaperMode = Boolean(appearance.paperMode);
  const isLightPaper = isPaperMode && isLightSurfaceHex(appearance.tintColor || "");
  const hasVisibleBg = appearance.bgOpacity > 0.01;
  const effectiveBgOpacity = showArrangeChrome
    ? Math.max(0.26, appearance.bgOpacity)
    : appearance.bgOpacity;
  const computedBg =
    effectiveBgOpacity > 0.01
      ? hexToRgba(appearance.tintColor || "#101114", effectiveBgOpacity)
      : "transparent";
  const computedBlur =
    (hasVisibleBg || showArrangeChrome) &&
    (showArrangeChrome ? Math.max(8, appearance.bgBlurPx) : appearance.bgBlurPx) > 0
      ? `blur(${
          showArrangeChrome ? Math.max(8, appearance.bgBlurPx) : appearance.bgBlurPx
        }px)`
      : undefined;
  const computedBorder = showArrangeChrome
    ? selected
      ? "var(--st-accent)"
      : isLightPaper
      ? "rgba(30, 27, 24, 0.55)"
      : "rgba(255, 255, 255, 0.36)"
    : appearance.borderOpacity > 0.01
    ? isLightPaper
      ? `rgba(30, 27, 24, ${Math.min(0.65, appearance.borderOpacity + 0.14)})`
      : `rgba(255, 255, 255, ${appearance.borderOpacity})`
    : "transparent";
  const computedRadius =
    isPaperMode && !showArrangeChrome && (appearance.radius === "soft" || appearance.radius === "rounded")
      ? "16px 22px 15px 20px / 20px 15px 22px 16px"
      : WIDGET_RADIUS_PX[appearance.radius];

  const isPopupOpen = showArrangeChrome && (styleMenuOpen || menuOpen || editingTitle);
  const resolvedZIndex = isPopupOpen
    ? Math.max(widget.zIndex, 9999)
    : dragging || resizing
    ? Math.max(widget.zIndex, 9998)
    : showArrangeChrome && selected
    ? Math.max(widget.zIndex, 40)
    : widget.zIndex;

  const transparentPassThrough =
    !showArrangeChrome &&
    widget.kind === "timer" &&
    appearance.bgOpacity <= 0.02;

  const canDeleteInstance =
    widget.id !== "timer" && widget.id !== "clock-primary";

  return (
    <section
      ref={sectionRef}
      aria-label={widget.title}
      data-pet-perch="true"
      data-widget-id={widget.id}
      data-widget-kind={widget.kind}
      data-widget-locked={widget.locked ? "true" : "false"}
      data-widget-selected={showArrangeChrome && selected ? "true" : "false"}
      data-paper-surface={
        isPaperMode && hasVisibleBg ? (isLightPaper ? "light" : "dark") : undefined
      }
      onPointerDownCapture={() => {
        onBringToFront(widget.id);
        if (showArrangeChrome) onSelect(widget.id);
      }}
      onFocusCapture={() => onBringToFront(widget.id)}
      onPointerDown={handleSurfacePointerDown}
      onPointerMove={handleSurfacePointerMove}
      onPointerUp={handleSurfacePointerUp}
      onPointerCancel={handleSurfacePointerUp}
      onClickCapture={(e) => {
        if (suppressNextClickRef.current) {
          suppressNextClickRef.current = false;
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      style={{
        left: `${leftPx}px`,
        top: `${topPx}px`,
        width: `${clampedWidth}px`,
        minHeight: `${clampedHeight}px`,
        zIndex: resolvedZIndex,
        transform: dragging && dragTiltDeg !== 0 ? `rotate(${dragTiltDeg.toFixed(2)}deg)` : undefined,
        transition: dragging ? undefined : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        backgroundColor: computedBg,
        borderColor: computedBorder,
        borderWidth: isPaperMode && !showArrangeChrome && hasVisibleBg ? "1.5px" : "1px",
        borderStyle: showArrangeChrome ? "dashed" : "solid",
        borderRadius: computedRadius,
        backdropFilter: computedBlur,
        WebkitBackdropFilter: computedBlur,
        touchAction: showArrangeChrome && !widget.locked ? "none" : undefined,
        boxShadow:
          !showArrangeChrome && appearance.bgOpacity > 0.08
            ? isPaperMode
              ? isLightPaper
                ? "3px 4px 0 rgba(18, 15, 12, 0.36), 0 14px 32px rgba(0, 0, 0, 0.22)"
                : "2px 3px 0 rgba(0, 0, 0, 0.42), 0 16px 38px rgba(0, 0, 0, 0.28)"
              : "0 16px 40px rgba(0, 0, 0, 0.28)"
            : undefined,
      }}
      className={`group absolute flex flex-col transition-[border-color,background-color] duration-150 ${
        isPaperMode && hasVisibleBg ? "studio-paper-card" : ""
      } ${showArrangeChrome && !widget.locked ? "cursor-grab active:cursor-grabbing" : ""} ${
        transparentPassThrough
          ? "pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_form]:pointer-events-auto [&_input]:pointer-events-auto [&_nav]:pointer-events-auto [&_select]:pointer-events-auto"
          : ""
      } ${
        showArrangeChrome && (dragging || resizing || selected)
          ? "ring-2 ring-[var(--st-accent)]/80"
          : ""
      }`}
    >
      {/* Arrange Mode Chrome (desktop + mobile touch-friendly floating bar when selected/active) */}
      {showArrangeChrome && (selected || dragging || resizing || !mobileStage) && (
        (() => {
          const compactChrome = clampedWidth < 410;
          const defaultBelow = topPx < 48;
          const dockChromeAtBottom =
            dragLockedBelow !== null ? dragLockedBelow : defaultBelow;
          const pillH = mobileStage ? "h-7" : compactChrome ? "h-5" : "h-6";

          return (
            <div
              data-arrange-chrome="true"
              className={`studio-panel-solid pointer-events-auto absolute left-0 right-0 ${
                dockChromeAtBottom ? "top-[calc(100%+4px)]" : "bottom-[calc(100%+4px)]"
              } z-30 flex max-w-full flex-wrap items-center justify-between gap-1 rounded-2xl p-1 shadow-xl`}
            >
              {editingTitle ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onRename(widget.id, titleDraft);
                    setEditingTitle(false);
                  }}
                  className="flex min-w-0 flex-1 items-center gap-1"
                >
                  <input
                    autoFocus
                    type="text"
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    aria-label="Widget name"
                    className="min-w-0 flex-1 rounded-lg bg-black/50 px-2 py-0.5 text-[11px] text-white"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-[var(--st-accent)] px-2 py-0.5 text-[10px] font-semibold text-[var(--st-on-accent)]"
                  >
                    Save
                  </button>
                </form>
              ) : (
                <button
                  ref={dragHandleRef}
                  type="button"
                  disabled={widget.locked}
                  onPointerDown={handleDragDown}
                  onPointerMove={handleDragMove}
                  onPointerUp={endDragSession}
                  onLostPointerCapture={endDragSession}
                  onKeyDown={handleDragKeyDown}
                  aria-label={`Move ${widget.title}. Drag or use arrow keys.`}
                  className={`studio-drag-handle inline-flex min-w-0 ${
                    compactChrome
                      ? "max-w-[116px] px-2 text-[10px]"
                      : "max-w-[190px] px-2.5 text-[11px]"
                  } shrink items-center gap-1 rounded-full bg-black/45 py-0.5 font-medium text-white ${
                    dragging ? "is-dragging" : ""
                  }`}
                >
                  <DragHandleIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{widget.title}</span>
                </button>
              )}

              <div
                className={`flex max-w-full flex-wrap items-center ${
                  compactChrome ? "gap-0.5" : "gap-1"
                }`}
              >
                {!compactChrome &&
                  (["S", "M", "L", "XL"] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onSetPreset(widget.id, sz, stage)}
                      aria-label={`Set ${widget.title} size ${sz}`}
                      className={`hidden ${pillH} min-w-6 items-center justify-center rounded-full px-1.5 text-[10px] font-semibold sm:inline-flex ${
                        widget.sizePreset === sz
                          ? "bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                          : "bg-black/40 text-white/80 hover:text-white"
                      }`}
                    >
                      {sz}
                    </button>
                  ))}

                <button
                  type="button"
                  onClick={() => {
                    onBringToFront(widget.id);
                    setTitleDraft(widget.title);
                    setEditingTitle((v) => !v);
                    setStyleMenuOpen(false);
                    setMenuOpen(false);
                  }}
                  aria-label={`Rename ${widget.title}`}
                  title="Rename Widget"
                  className={`inline-flex ${pillH} ${
                    compactChrome ? "w-6" : "w-6"
                  } items-center justify-center rounded-full bg-black/40 text-white/80 hover:text-white`}
                >
                  <PencilIcon className="h-3 w-3" />
                </button>

                <button
                  type="button"
                  onClick={() => onDuplicate(widget.id)}
                  aria-label={`Duplicate ${widget.title}`}
                  title="Duplicate Widget"
                  className={`hidden ${pillH} w-6 items-center justify-center rounded-full bg-black/40 text-white/80 hover:text-white sm:inline-flex`}
                >
                  <CopyIcon className="h-3 w-3" />
                </button>

                <button
                  ref={styleBtnRef}
                  type="button"
                  onClick={() => {
                    onBringToFront(widget.id);
                    setStyleMenuOpen((s) => !s);
                    setMenuOpen(false);
                  }}
                  aria-expanded={styleMenuOpen}
                  aria-label={`Customize appearance for ${widget.title}`}
                  title="Surface, Transparency & Style"
                  className={`inline-flex ${pillH} items-center gap-1 rounded-full ${
                    compactChrome ? "px-1.5 text-[10px]" : "px-2 text-[11px]"
                  } transition-colors ${
                    styleMenuOpen
                      ? "bg-[var(--st-accent)] font-semibold text-[var(--st-on-accent)]"
                      : "bg-black/40 text-white/80 hover:text-white"
                  }`}
                >
                  <PaletteIcon className="h-3 w-3 shrink-0" />
                  <span className="hidden sm:inline">Style</span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdate(widget.id, { locked: !widget.locked })}
                  aria-label={widget.locked ? `Unlock ${widget.title}` : `Lock ${widget.title}`}
                  title={widget.locked ? "Unlock widget" : "Lock position"}
                  className={`inline-flex ${pillH} w-6 items-center justify-center rounded-full bg-black/40 text-white/80 hover:text-white`}
                >
                  {widget.locked ? (
                    <LockIcon className="h-3 w-3 text-[var(--st-accent)]" />
                  ) : (
                    <UnlockIcon className="h-3 w-3" />
                  )}
                </button>

                <button
                  ref={alignBtnRef}
                  type="button"
                  onClick={() => {
                    onBringToFront(widget.id);
                    setMenuOpen((o) => !o);
                    setStyleMenuOpen(false);
                  }}
                  aria-expanded={menuOpen}
                  aria-label={`Widget actions and alignment for ${widget.title}`}
                  className={`inline-flex ${pillH} items-center rounded-full bg-black/40 ${
                    compactChrome ? "px-1.5 text-[10px]" : "px-2 text-[11px]"
                  } text-white/85 hover:text-white`}
                >
                  {mobileStage ? "Edit" : "Align"}
                </button>

                {canDeleteInstance ? (
                  <button
                    type="button"
                    onClick={() => onDelete(widget.id)}
                    aria-label={`Delete ${widget.title}`}
                    title={`Delete ${widget.title}`}
                    className={`inline-flex ${pillH} w-6 items-center justify-center rounded-full bg-black/40 text-rose-300 hover:bg-rose-500/25`}
                  >
                    <TrashIcon className="h-3 w-3" />
                  </button>
                ) : (
                  widget.id !== "timer" && (
                    <button
                      type="button"
                      onClick={() => onUpdate(widget.id, { visible: false }, stage)}
                      aria-label={`Hide ${widget.title}`}
                      className={`inline-flex ${pillH} w-6 items-center justify-center rounded-full bg-black/40 text-white/80 hover:text-white`}
                    >
                      <CloseIcon className="h-3 w-3" />
                    </button>
                  )
                )}
              </div>

              <FloatingSettingPopover
                open={styleMenuOpen}
                title={`${widget.title} Surface`}
                onClose={() => setStyleMenuOpen(false)}
                anchorRef={sectionRef}
                ignoreRefs={[styleBtnRef]}
                widthClassName="w-72"
                ariaLabel={`${widget.title} appearance settings`}
              >
                <WidgetAppearanceEditor
                  widget={widget}
                  hydration={hydration}
                  onUpdateHydrationSettings={onUpdateHydrationSettings}
                  onOpenHydrationSettings={
                    onOpenHydrationSettings
                      ? () => {
                          setStyleMenuOpen(false);
                          onOpenHydrationSettings();
                        }
                      : undefined
                  }
                  onChange={(nextPatch) => onUpdateAppearance(widget.id, nextPatch)}
                  onReset={() => onUpdateAppearance(widget.id, null)}
                  onApplyToAll={(next) => {
                    onApplyAppearanceToAll(next);
                    setStyleMenuOpen(false);
                  }}
                />
              </FloatingSettingPopover>

              <FloatingSettingPopover
                open={menuOpen}
                title={`Align & Size · ${widget.title}`}
                onClose={() => setMenuOpen(false)}
                anchorRef={sectionRef}
                ignoreRefs={[alignBtnRef]}
                widthClassName="w-56"
                role="menu"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="grid grid-cols-4 gap-1 border-b border-white/10 pb-2">
                    {(["S", "M", "L", "XL"] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => onSetPreset(widget.id, sz, stage)}
                        aria-label={`Set ${widget.title} size ${sz}`}
                        className={`rounded-lg py-1 text-center text-[10px] font-semibold ${
                          widget.sizePreset === sz
                            ? "bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                            : "bg-white/10 hover:bg-white/15"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        ["center", "Center"],
                        ["top-left", "Top Left"],
                        ["top-right", "Top Right"],
                        ["bottom-left", "Bottom Left"],
                        ["bottom-right", "Bottom Right"],
                      ] as const
                    ).map(([spot, text]) => (
                      <button
                        key={spot}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onDock(widget.id, spot, stage);
                          setMenuOpen(false);
                        }}
                        className="rounded-lg bg-white/[0.06] px-2 py-1 text-left text-[11px] hover:bg-white/14"
                      >
                        {text}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col gap-0.5 border-t border-white/10 pt-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        const currentlyShown = isUtilityCard
                          ? widget.showTitle !== false
                          : widget.showTitle === true;
                        onUpdate(widget.id, { showTitle: !currentlyShown });
                        setMenuOpen(false);
                      }}
                      className="rounded-lg px-2 py-1 text-left text-[11px] hover:bg-white/10"
                    >
                      {(isUtilityCard ? widget.showTitle !== false : widget.showTitle === true)
                        ? "Hide Title Label"
                        : "Show Title Label"}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onDuplicate(widget.id);
                        setMenuOpen(false);
                      }}
                      className="rounded-lg px-2 py-1 text-left text-[11px] hover:bg-white/10"
                    >
                      Duplicate Widget
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onBringToFront(widget.id);
                        setMenuOpen(false);
                      }}
                      className="rounded-lg px-2 py-1 text-left text-[11px] hover:bg-white/10"
                    >
                      Bring Forward
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSendToBack(widget.id);
                        setMenuOpen(false);
                      }}
                      className="rounded-lg px-2 py-1 text-left text-[11px] hover:bg-white/10"
                    >
                      Send Backward
                    </button>
                  </div>
                </div>
              </FloatingSettingPopover>
            </div>
          );
        })()
      )}

      {/* Subtle header on utility panels OR widgets whose custom title badge is turned on */}
      {showCardTitleHeader && (
        <div className="flex min-h-7 items-center justify-between gap-2 px-4 pt-2.5 pb-0.5">
          <span className="min-w-0 truncate text-[10px] font-semibold uppercase tracking-[0.14em] opacity-75">
            {widget.title}
          </span>
          {!showArrangeChrome && widget.id !== "timer" && (
            <button
              type="button"
              onClick={() => onUpdate(widget.id, { visible: false }, stage)}
              aria-label={`Close ${widget.title}`}
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full opacity-60 hover:bg-white/10 hover:opacity-100"
            >
              <CloseIcon className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      {/* Widget Content */}
      <div
        style={{ opacity: appearance.textOpacity }}
        className={`flex flex-1 flex-col justify-center transition-opacity ${
          isUtilityCard || appearance.bgOpacity > 0.08 ? "px-4 py-3" : "p-2"
        }`}
      >
        {children}
      </div>

      {/* Bottom-Right Touch & Mouse Resize Handle (Arrange Mode only) */}
      {showArrangeChrome && !widget.locked && (selected || !mobileStage) && (
        <button
          ref={resizeHandleRef}
          data-arrange-chrome="true"
          type="button"
          onPointerDown={handleResizeDown}
          onPointerMove={handleResizeMove}
          onPointerUp={handleResizeEnd}
          onLostPointerCapture={handleResizeEnd}
          aria-label={`Resize ${widget.title}`}
          className="studio-resize-handle inline-flex absolute bottom-1 right-1 h-7 w-7 cursor-nwse-resize items-center justify-center rounded-full bg-black/55 text-white shadow md:bottom-1.5 md:right-1.5 md:h-5 md:w-5"
        >
          <ResizeGripIcon className="h-3.5 w-3.5" />
        </button>
      )}
    </section>
  );
}
