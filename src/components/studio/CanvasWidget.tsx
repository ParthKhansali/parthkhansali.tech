"use client";

import { useEffect, useRef, useState } from "react";
import {
  CloseIcon,
  DragHandleIcon,
  LockIcon,
  PaletteIcon,
  ResizeGripIcon,
  UnlockIcon,
} from "@/components/studio/StudyIcons";
import { WidgetAppearanceEditor } from "@/components/studio/WidgetAppearanceEditor";
import {
  hexToRgba,
  isCardDefaultKind,
  resolveWidgetAppearance,
  WIDGET_RADIUS_PX,
} from "@/lib/studio/widgetAppearance";
import type { SizePreset, WidgetAppearance, WidgetLayoutItem } from "@/types/studio";

interface CanvasWidgetProps {
  widget: WidgetLayoutItem;
  stageSize: { width: number; height: number };
  filmMode: boolean;
  arrangeMode: boolean;
  snapToGrid: boolean;
  onUpdate: (id: string, patch: Partial<WidgetLayoutItem>) => void;
  onUpdateAppearance: (id: string, patch: Partial<WidgetAppearance> | null) => void;
  onApplyAppearanceToAll: (appearance: WidgetAppearance) => void;
  onBringToFront: (id: string) => void;
  onSetPreset: (id: string, preset: SizePreset) => void;
  onDock: (
    id: string,
    spot: "center" | "top-left" | "top-right" | "bottom-left" | "bottom-right"
  ) => void;
  onDragStateChange: (dragging: boolean) => void;
  children: React.ReactNode;
}

export function CanvasWidget({
  widget,
  stageSize,
  filmMode,
  arrangeMode,
  snapToGrid,
  onUpdate,
  onUpdateAppearance,
  onApplyAppearanceToAll,
  onBringToFront,
  onSetPreset,
  onDock,
  onDragStateChange,
  children,
}: CanvasWidgetProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const dragHandleRef = useRef<HTMLButtonElement | null>(null);
  const resizeHandleRef = useRef<HTMLButtonElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);

  const dragOriginRef = useRef<{
    startX: number;
    startY: number;
    initLeftPx: number;
    initTopPx: number;
  }>({ startX: 0, startY: 0, initLeftPx: 0, initTopPx: 0 });

  const surfaceDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    initLeftPx: number;
    initTopPx: number;
    active: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);
  const [dragLockedBelow, setDragLockedBelow] = useState<boolean | null>(null);

  const resizeOriginRef = useRef<{
    startX: number;
    startY: number;
    initW: number;
    initH: number;
  }>({ startX: 0, startY: 0, initW: 300, initH: 300 });

  const stageW = Math.max(320, stageSize.width);
  const stageH = Math.max(480, stageSize.height);
  const clampedWidth = Math.min(widget.width, stageW - 16);
  const clampedHeight = Math.min(widget.height, stageH - 16);

  // Allow free edge-bleed (including negative top/left space so content can pin flush to screen edges)
  // while keeping at least a small grabbable strip inside the viewport.
  const minVisibleX = Math.min(40, Math.round(clampedWidth * 0.35));
  const minVisibleY = Math.min(28, Math.round(clampedHeight * 0.35));
  const minLeft = -(clampedWidth - minVisibleX);
  const maxLeft = stageW - minVisibleX;
  const minTop = -(clampedHeight - minVisibleY);
  const maxTop = stageH - minVisibleY;

  const clampPosition = (nextL: number, nextT: number) => ({
    left: Math.max(minLeft, Math.min(nextL, maxLeft)),
    top: Math.max(minTop, Math.min(nextT, maxTop)),
  });

  const rawLeftPx = Math.max(minLeft, Math.min((widget.xPct / 100) * stageW, maxLeft));
  const leftPx =
    !arrangeMode && !dragging && stageW >= 768 && widget.xPct >= 0 && widget.xPct <= 85
      ? Math.min(rawLeftPx, Math.max(12, stageW - clampedWidth - 16))
      : rawLeftPx;
  const topPx = Math.max(minTop, Math.min((widget.yPct / 100) * stageH, maxTop));

  useEffect(() => {
    if (!styleMenuOpen && !menuOpen) return;
    const handleOutsideDown = (e: PointerEvent) => {
      if (sectionRef.current && !sectionRef.current.contains(e.target as Node)) {
        setStyleMenuOpen(false);
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setStyleMenuOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", handleOutsideDown, true);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("pointerdown", handleOutsideDown, true);
      window.removeEventListener("keydown", handleKey);
    };
  }, [styleMenuOpen, menuOpen]);

  const applyDragPosition = (dx: number, dy: number, baseL: number, baseT: number) => {
    let nextLeft = baseL + dx;
    let nextTop = baseT + dy;

    if (snapToGrid) {
      nextLeft = Math.round(nextLeft / 16) * 16;
      nextTop = Math.round(nextTop / 16) * 16;
    }

    const clamped = clampPosition(nextLeft, nextTop);
    onUpdate(widget.id, {
      xPct: Number(((clamped.left / stageW) * 100).toFixed(2)),
      yPct: Number(((clamped.top / stageH) * 100).toFixed(2)),
    });
  };

  const handleDragDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    onBringToFront(widget.id);
    if (widget.locked || e.button !== 0) return;
    e.preventDefault();
    const nextLockedBelow = topPx < 36 && stageW >= 768;
    setDragLockedBelow(nextLockedBelow);
    dragOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initLeftPx: leftPx,
      initTopPx: topPx,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    onDragStateChange(true);
  };

  const handleDragMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    applyDragPosition(
      e.clientX - dragOriginRef.current.startX,
      e.clientY - dragOriginRef.current.startY,
      dragOriginRef.current.initLeftPx,
      dragOriginRef.current.initTopPx
    );
  };

  const handleDragEnd = () => {
    setDragging(false);
    setDragLockedBelow(null);
    onDragStateChange(false);
  };

  const handleSurfacePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    onBringToFront(widget.id);
    if (!showArrangeChrome || widget.locked || e.button !== 0) return;
    const targetEl = e.target as HTMLElement | null;
    if (
      targetEl?.closest(
        'button, input, select, textarea, a, label, [role="button"], [role="dialog"], [role="menu"], .studio-resize-handle'
      )
    ) {
      return;
    }
    surfaceDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      initLeftPx: leftPx,
      initTopPx: topPx,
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
      setDragLockedBelow(pending.initTopPx < 36 && stageW >= 768);
      setDragging(true);
      onDragStateChange(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer already released
      }
    }
    applyDragPosition(dx, dy, pending.initLeftPx, pending.initTopPx);
  };

  const handleSurfacePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const pending = surfaceDragRef.current;
    if (!pending || pending.pointerId !== e.pointerId) return;
    if (pending.active) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore capture cleanup failure
      }
      setDragging(false);
      setDragLockedBelow(null);
      onDragStateChange(false);
    }
    surfaceDragRef.current = null;
  };

  const handleDragKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (widget.locked) return;
    const stepPct = e.shiftKey ? 4 : 1.5;
    let nextX = widget.xPct;
    let nextY = widget.yPct;

    if (e.key === "ArrowLeft") nextX -= stepPct;
    else if (e.key === "ArrowRight") nextX += stepPct;
    else if (e.key === "ArrowUp") nextY -= stepPct;
    else if (e.key === "ArrowDown") nextY += stepPct;
    else return;

    e.preventDefault();
    const minPctX = (minLeft / stageW) * 100;
    const maxPctX = (maxLeft / stageW) * 100;
    const minPctY = (minTop / stageH) * 100;
    const maxPctY = (maxTop / stageH) * 100;
    onUpdate(widget.id, {
      xPct: Math.max(minPctX, Math.min(maxPctX, Number(nextX.toFixed(2)))),
      yPct: Math.max(minPctY, Math.min(maxPctY, Number(nextY.toFixed(2)))),
    });
  };

  const handleResizeDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    onBringToFront(widget.id);
    if (widget.locked || e.button !== 0) return;
    e.preventDefault();
    resizeOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initW: widget.width,
      initH: widget.height,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setResizing(true);
  };

  const handleResizeMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - resizeOriginRef.current.startX;
    const dy = e.clientY - resizeOriginRef.current.startY;
    const minW = widget.kind === "timer" ? 240 : 140;
    const minH =
      widget.kind === "clock" ||
      widget.kind === "quote" ||
      widget.kind === "study-anchor" ||
      widget.kind === "battery"
        ? 56
        : 110;
    const maxW = Math.max(minW, stageW - 16);
    const maxH = Math.max(minH, stageH - 16);

    const nextW = Math.max(minW, Math.min(maxW, Math.round(resizeOriginRef.current.initW + dx)));
    const nextH = Math.max(minH, Math.min(maxH, Math.round(resizeOriginRef.current.initH + dy)));
    const nextMinLeft = -(nextW - Math.min(40, Math.round(nextW * 0.35)));
    const nextMinTop = -(nextH - Math.min(28, Math.round(nextH * 0.35)));
    const adjLeft = Math.max(nextMinLeft, Math.min(leftPx, stageW - Math.min(40, Math.round(nextW * 0.35))));
    const adjTop = Math.max(nextMinTop, Math.min(topPx, stageH - Math.min(28, Math.round(nextH * 0.35))));
    onUpdate(widget.id, {
      xPct: Number(((adjLeft / stageW) * 100).toFixed(2)),
      yPct: Number(((adjTop / stageH) * 100).toFixed(2)),
      width: nextW,
      height: nextH,
      sizePreset: "custom",
    });
  };

  const handleResizeEnd = () => {
    setResizing(false);
  };

  const isUtilityCard = isCardDefaultKind(widget.kind);
  const showArrangeChrome = arrangeMode && !filmMode;

  const appearance = resolveWidgetAppearance(widget);
  const hasVisibleBg = appearance.bgOpacity > 0.01;
  const effectiveBgOpacity = showArrangeChrome
    ? Math.max(0.26, appearance.bgOpacity)
    : appearance.bgOpacity;
  const computedBg =
    effectiveBgOpacity > 0.01
      ? hexToRgba(appearance.tintColor || "#101114", effectiveBgOpacity)
      : "transparent";
  const computedBlur =
    (hasVisibleBg || showArrangeChrome) && (showArrangeChrome ? Math.max(8, appearance.bgBlurPx) : appearance.bgBlurPx) > 0
      ? `blur(${showArrangeChrome ? Math.max(8, appearance.bgBlurPx) : appearance.bgBlurPx}px)`
      : undefined;
  const computedBorder = showArrangeChrome
    ? "rgba(255, 255, 255, 0.36)"
    : appearance.borderOpacity > 0.01
    ? `rgba(255, 255, 255, ${appearance.borderOpacity})`
    : "transparent";
  const computedRadius = WIDGET_RADIUS_PX[appearance.radius];

  const isPopupOpen = showArrangeChrome && (styleMenuOpen || menuOpen);
  const resolvedZIndex = isPopupOpen
    ? Math.max(widget.zIndex, 9999)
    : dragging || resizing
    ? Math.max(widget.zIndex, 9998)
    : widget.zIndex;

  const transparentPassThrough =
    !showArrangeChrome &&
    widget.kind === "timer" &&
    appearance.bgOpacity <= 0.02;

  return (
    <section
      ref={sectionRef}
      aria-label={widget.title}
      data-pet-perch="true"
      data-widget-id={widget.id}
      data-widget-kind={widget.kind}
      data-widget-locked={widget.locked ? "true" : "false"}
      onPointerDownCapture={() => onBringToFront(widget.id)}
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
        backgroundColor: computedBg,
        borderColor: computedBorder,
        borderWidth: "1px",
        borderStyle: showArrangeChrome ? "dashed" : "solid",
        borderRadius: computedRadius,
        backdropFilter: computedBlur,
        WebkitBackdropFilter: computedBlur,
        boxShadow:
          !showArrangeChrome && appearance.bgOpacity > 0.08
            ? "0 16px 40px rgba(0, 0, 0, 0.28)"
            : undefined,
      }}
      className={`group absolute flex flex-col ${
        dragging || resizing
          ? "transition-[border-color,background-color] duration-150"
          : "transition-[left,top,border-color,background-color] duration-300 ease-out"
      } ${showArrangeChrome && !widget.locked ? "cursor-grab active:cursor-grabbing" : ""} ${
        transparentPassThrough
          ? "pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_form]:pointer-events-auto [&_input]:pointer-events-auto [&_nav]:pointer-events-auto [&_select]:pointer-events-auto"
          : ""
      } ${
        isUtilityCard || widget.kind === "timer"
          ? "max-md:!static max-md:!w-full max-md:!min-h-0"
          : "max-md:!static max-md:!w-fit max-md:!max-w-full max-md:!min-h-0"
      } ${showArrangeChrome && (dragging || resizing) ? "ring-2 ring-[var(--st-accent)]" : ""}`}
    >
      {/* Drag / Size Toolbar ONLY visible when Arrange Mode is active (external on desktop so widget contents never jump!) */}
      {showArrangeChrome && (
        (() => {
          const isDesktopStage = stageW >= 768;
          const compactChrome = clampedWidth < 390;
          const defaultBelow = topPx < 36 && isDesktopStage;
          const dockChromeAtBottom =
            dragLockedBelow !== null ? dragLockedBelow : defaultBelow;
          const pillH = compactChrome ? "h-5" : "h-6";
          const chromeAnchorY = isDesktopStage
            ? dockChromeAtBottom
              ? topPx + clampedHeight + 4
              : Math.max(8, topPx - 36)
            : topPx;
          const openUpward = chromeAnchorY > stageH * 0.56;
          const popoverVertical = openUpward ? "bottom-full mb-1" : "top-full mt-1";
          const clampPopoverLeft = (popWidth: number, preferRight: boolean) => {
            const w = Math.min(popWidth, Math.max(140, stageW - 16));
            const preferred = preferRight ? clampedWidth - w : 0;
            const minRel = 8 - leftPx;
            const maxRel = stageW - w - 8 - leftPx;
            return Math.max(minRel, Math.min(preferred, maxRel));
          };
          const styleLeft = clampPopoverLeft(288, leftPx + 296 > stageW);
          const dockLeft = clampPopoverLeft(168, leftPx + clampedWidth >= 176);
          const toolbarContainerCls = isDesktopStage
            ? dockChromeAtBottom
              ? "studio-panel-solid absolute left-0 right-0 top-[calc(100%+4px)] z-20 flex max-w-full flex-wrap items-center justify-between gap-1 rounded-2xl p-1 shadow-xl"
              : "studio-panel-solid absolute left-0 right-0 bottom-[calc(100%+4px)] z-20 flex max-w-full flex-wrap items-center justify-between gap-1 rounded-2xl p-1 shadow-xl"
            : "relative flex max-w-full flex-wrap items-center justify-between gap-1 px-2 pt-2 pb-1";

          return (
            <div className={toolbarContainerCls}>
              <button
                ref={dragHandleRef}
                type="button"
                disabled={widget.locked}
                onPointerDown={handleDragDown}
                onPointerMove={handleDragMove}
                onPointerUp={handleDragEnd}
                onLostPointerCapture={handleDragEnd}
                onKeyDown={handleDragKeyDown}
                aria-label={`Move ${widget.title}. Drag or use arrow keys.`}
                className={`studio-drag-handle inline-flex min-w-0 ${
                  compactChrome ? "max-w-[92px] px-2 text-[10px]" : "max-w-full px-2.5 text-[11px]"
                } shrink items-center gap-1 rounded-full bg-black/45 py-0.5 font-medium text-white ${
                  dragging ? "is-dragging" : ""
                }`}
              >
                <DragHandleIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{widget.title}</span>
              </button>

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
                      onClick={() => onSetPreset(widget.id, sz)}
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
                  <span>Style</span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdate(widget.id, { locked: !widget.locked })}
                  aria-label={widget.locked ? `Unlock ${widget.title}` : `Lock ${widget.title}`}
                  className={`inline-flex ${pillH} ${
                    compactChrome ? "w-5" : "w-6"
                  } items-center justify-center rounded-full bg-black/40 text-white/80 hover:text-white`}
                >
                  {widget.locked ? (
                    <LockIcon className="h-3 w-3" />
                  ) : (
                    <UnlockIcon className="h-3 w-3" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onBringToFront(widget.id);
                    setMenuOpen((o) => !o);
                    setStyleMenuOpen(false);
                  }}
                  aria-expanded={menuOpen}
                  aria-label={`Dock options for ${widget.title}`}
                  className={`inline-flex ${pillH} items-center rounded-full bg-black/40 ${
                    compactChrome ? "px-1.5 text-[10px]" : "px-2 text-[11px]"
                  } text-white/80 hover:text-white`}
                >
                  Dock
                </button>

                {widget.id !== "timer" && (
                  <button
                    type="button"
                    onClick={() => onUpdate(widget.id, { visible: false })}
                    aria-label={`Hide ${widget.title}`}
                    className={`inline-flex ${pillH} ${
                      compactChrome ? "w-5" : "w-6"
                    } items-center justify-center rounded-full bg-black/40 text-white/80 hover:text-white`}
                  >
                    <CloseIcon className="h-3 w-3" />
                  </button>
                )}
              </div>

              {styleMenuOpen && (
                <div
                  style={{ left: `${styleLeft}px` }}
                  className={`studio-panel-solid absolute ${popoverVertical} z-50 max-h-[min(70vh,28rem)] w-72 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-2xl p-3 text-left text-xs shadow-2xl`}
                  role="dialog"
                  aria-label={`${widget.title} appearance settings`}
                >
                  <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
                    <span className="font-semibold text-white">{widget.title} Surface</span>
                    <button
                      type="button"
                      onClick={() => setStyleMenuOpen(false)}
                      aria-label="Close style menu"
                      className="opacity-70 hover:opacity-100"
                    >
                      <CloseIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <WidgetAppearanceEditor
                    widget={widget}
                    onChange={(nextPatch) => onUpdateAppearance(widget.id, nextPatch)}
                    onReset={() => onUpdateAppearance(widget.id, null)}
                    onApplyToAll={(next) => {
                      onApplyAppearanceToAll(next);
                      setStyleMenuOpen(false);
                    }}
                  />
                </div>
              )}

              {menuOpen && (
                <div
                  style={{ left: `${dockLeft}px` }}
                  className={`studio-panel-solid absolute ${popoverVertical} z-50 flex w-44 max-w-[calc(100vw-1rem)] flex-col gap-0.5 rounded-2xl p-1.5 text-xs shadow-xl`}
                  role="menu"
                >
                  {compactChrome && (
                    <div className="mb-1 flex items-center justify-between gap-1 border-b border-white/10 pb-1.5">
                      {(["S", "M", "L", "XL"] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => onSetPreset(widget.id, sz)}
                          aria-label={`Set ${widget.title} size ${sz}`}
                          className={`flex-1 rounded-lg py-1 text-center text-[10px] font-semibold ${
                            widget.sizePreset === sz
                              ? "bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                              : "bg-white/10 text-white/85 hover:bg-white/15"
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  )}
                  {(
                    [
                      ["center", "Center Stage"],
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
                        onDock(widget.id, spot);
                        setMenuOpen(false);
                      }}
                      className="rounded-xl px-2.5 py-1.5 text-left hover:bg-white/10"
                    >
                      {text}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })()
      )}

      {/* Subtle header on utility panels (Tasks / Sound / Notes), kept stable in Arrange Mode so contents stay aligned */}
      {isUtilityCard && !filmMode && (
        <div className="flex min-h-8 items-center justify-between gap-2 px-4 pt-3 pb-1">
          <span className="min-w-0 truncate text-[11px] font-semibold uppercase tracking-[0.14em] opacity-75">
            {widget.title}
          </span>
          {!showArrangeChrome && (
            <button
              type="button"
              onClick={() => onUpdate(widget.id, { visible: false })}
              aria-label={`Close ${widget.title}`}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full opacity-65 hover:bg-white/10 hover:opacity-100"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Widget Content */}
      <div
        style={{ opacity: appearance.textOpacity }}
        className={`flex flex-1 flex-col justify-center transition-opacity ${
          isUtilityCard || appearance.bgOpacity > 0.08
            ? "px-4 py-3"
            : "p-2"
        }`}
      >
        {children}
      </div>

      {/* Bottom-Right Free Resize Handle (Arrange Mode only) */}
      {showArrangeChrome && !widget.locked && (
        <button
          ref={resizeHandleRef}
          type="button"
          onPointerDown={handleResizeDown}
          onPointerMove={handleResizeMove}
          onPointerUp={handleResizeEnd}
          onLostPointerCapture={handleResizeEnd}
          aria-label={`Resize ${widget.title}`}
          className="studio-resize-handle absolute bottom-1.5 right-1.5 hidden h-5 w-5 cursor-nwse-resize items-center justify-center rounded-full bg-black/50 text-white md:inline-flex"
        >
          <ResizeGripIcon className="h-3.5 w-3.5" />
        </button>
      )}
    </section>
  );
}
