"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CloseIcon, DragHandleIcon } from "@/components/studio/StudyIcons";
import { createVelocityTracker, rubberBandValue } from "@/lib/kinetic";

const SCREEN_MARGIN = 12;
const GAP_PX = 12;

interface FloatingSettingPopoverProps {
  open: boolean;
  title: string;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  ignoreRefs?: Array<React.RefObject<HTMLElement | null>>;
  widthClassName?: string;
  role?: "dialog" | "menu";
  ariaLabel?: string;
  children: React.ReactNode;
}

function clampCoord(val: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.max(min, Math.min(max, val));
}

function computeSideAdjacentPosition(
  anchorRect: DOMRect,
  popW: number,
  popH: number,
  vw: number,
  vh: number
): { x: number; y: number } {
  const maxX = Math.max(SCREEN_MARGIN, vw - popW - SCREEN_MARGIN);
  const maxY = Math.max(SCREEN_MARGIN, vh - popH - SCREEN_MARGIN);
  const alignedY = clampCoord(anchorRect.top, SCREEN_MARGIN, maxY);
  const alignedX = clampCoord(anchorRect.left, SCREEN_MARGIN, maxX);

  // 1. Place to the left or right of the widget first so live visuals remain uncovered
  const spaceLeft = anchorRect.left - SCREEN_MARGIN - GAP_PX;
  const spaceRight = vw - anchorRect.right - SCREEN_MARGIN - GAP_PX;

  if (spaceLeft >= popW && (spaceLeft >= spaceRight || spaceRight < popW)) {
    return { x: anchorRect.left - popW - GAP_PX, y: alignedY };
  }
  if (spaceRight >= popW) {
    return { x: anchorRect.right + GAP_PX, y: alignedY };
  }

  // 2. Try cleanly below or above without covering the widget
  const spaceBelow = vh - anchorRect.bottom - SCREEN_MARGIN - GAP_PX;
  const spaceAbove = anchorRect.top - SCREEN_MARGIN - GAP_PX;
  if (spaceBelow >= popH) {
    return { x: alignedX, y: anchorRect.bottom + GAP_PX };
  }
  if (spaceAbove >= popH) {
    return { x: alignedX, y: anchorRect.top - popH - GAP_PX };
  }

  // 3. Fallback when viewport is cramped: dock on the wider side and clamp strictly inside screen
  const preferLeft = spaceLeft > spaceRight;
  const rawX = preferLeft
    ? anchorRect.left - popW - GAP_PX
    : anchorRect.right + GAP_PX;
  return {
    x: clampCoord(rawX, SCREEN_MARGIN, maxX),
    y: alignedY,
  };
}

/**
 * Portal-based, non-overlapping, viewport-clamped floating setting panel.
 * Unmounts cleanly when closed so initial placement always stays aligned to its widget.
 */
export function FloatingSettingPopover(props: FloatingSettingPopoverProps) {
  if (!props.open || typeof document === "undefined") return null;
  const host =
    (document.fullscreenElement as HTMLElement | null) ??
    document.querySelector<HTMLElement>(".studio-root") ??
    document.body;
  if (!host) return null;

  return <FloatingSettingPopoverInner {...props} host={host} />;
}

function FloatingSettingPopoverInner({
  title,
  onClose,
  anchorRef,
  ignoreRefs = [],
  widthClassName = "w-72",
  role = "dialog",
  ariaLabel,
  host,
  children,
}: FloatingSettingPopoverProps & { host: HTMLElement }) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  const ignoreRefsRef = useRef(ignoreRefs);
  const dragSessionRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    initX: number;
    initY: number;
  } | null>(null);

  const [pos, setPos] = useState<{ x: number; y: number; origin: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [tiltDeg, setTiltDeg] = useState(0);
  const velRef = useRef(createVelocityTracker(3));

  useEffect(() => {
    onCloseRef.current = onClose;
    ignoreRefsRef.current = ignoreRefs;
  });

  useLayoutEffect(() => {
    const placeInitial = () => {
      const panel = panelRef.current;
      const anchor = anchorRef.current;
      if (!panel || typeof window === "undefined") return;
      const pRect = panel.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (!anchor) {
        setPos({
          x: clampCoord((vw - pRect.width) / 2, SCREEN_MARGIN, vw - pRect.width - SCREEN_MARGIN),
          y: clampCoord((vh - pRect.height) / 2, SCREEN_MARGIN, vh - pRect.height - SCREEN_MARGIN),
          origin: "center center",
        });
        return;
      }
      const aRect = anchor.getBoundingClientRect();
      const p = computeSideAdjacentPosition(aRect, pRect.width, pRect.height, vw, vh);
      const originX = p.x + pRect.width * 0.5 < aRect.left + aRect.width * 0.5 ? "right" : "left";
      const originY = p.y > aRect.bottom - 8 ? "top" : p.y + pRect.height < aRect.top + 8 ? "bottom" : "top";
      setPos({ ...p, origin: `${originX} ${originY}` });
    };

    const rafId = window.requestAnimationFrame(placeInitial);

    const handleResize = () => {
      const panel = panelRef.current;
      if (!panel) return;
      const pRect = panel.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setPos((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          x: clampCoord(prev.x, SCREEN_MARGIN, vw - pRect.width - SCREEN_MARGIN),
          y: clampCoord(prev.y, SCREEN_MARGIN, vh - pRect.height - SCREEN_MARGIN),
        };
      });
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, [anchorRef]);

  useEffect(() => {
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (panelRef.current?.contains(target)) return;
      if (ignoreRefsRef.current.some((r) => r.current?.contains(target))) return;
      onCloseRef.current();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
      }
    };
    window.addEventListener("pointerdown", handleOutside, true);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("pointerdown", handleOutside, true);
      window.removeEventListener("keydown", handleKey);
    };
  }, []);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement | null)?.closest("button")) return;
    const panel = panelRef.current;
    if (!panel) return;
    e.preventDefault();
    e.stopPropagation();

    const pRect = panel.getBoundingClientRect();
    const curX = pos?.x ?? pRect.left;
    const curY = pos?.y ?? pRect.top;
    dragSessionRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initX: curX,
      initY: curY,
    };
    velRef.current.reset();
    velRef.current.sample(e.clientX);
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const sess = dragSessionRef.current;
    if (!sess || sess.pointerId !== e.pointerId) return;
    const panel = panelRef.current;
    if (!panel) return;
    const pRect = panel.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const dx = e.clientX - sess.startClientX;
    const dy = e.clientY - sess.startClientY;
    setTiltDeg(velRef.current.sample(e.clientX));

    setPos((prev) => ({
      origin: prev?.origin ?? "top left",
      x: rubberBandValue(sess.initX + dx, SCREEN_MARGIN, Math.max(SCREEN_MARGIN, vw - pRect.width - SCREEN_MARGIN), 26),
      y: rubberBandValue(sess.initY + dy, SCREEN_MARGIN, Math.max(SCREEN_MARGIN, vh - pRect.height - SCREEN_MARGIN), 26),
    }));
  };

  const endHeaderDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const sess = dragSessionRef.current;
    if (!sess || sess.pointerId !== e.pointerId) return;
    dragSessionRef.current = null;
    setDragging(false);
    setTiltDeg(0);
    velRef.current.reset();
    const panel = panelRef.current;
    if (panel) {
      const pRect = panel.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setPos((prev) =>
        prev
          ? {
              ...prev,
              x: clampCoord(prev.x, SCREEN_MARGIN, vw - pRect.width - SCREEN_MARGIN),
              y: clampCoord(prev.y, SCREEN_MARGIN, vh - pRect.height - SCREEN_MARGIN),
            }
          : prev
      );
    }
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
  };

  return createPortal(
    <div
      ref={panelRef}
      role={role}
      aria-label={ariaLabel ?? title}
      data-floating-popover="true"
      data-arrange-chrome="true"
      data-no-widget-drag="true"
      onPointerDownCapture={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      style={{
        left: pos ? `${Math.round(pos.x)}px` : `${SCREEN_MARGIN}px`,
        top: pos ? `${Math.round(pos.y)}px` : `${SCREEN_MARGIN}px`,
        opacity: pos ? 1 : 0,
        transformOrigin: pos?.origin ?? "top left",
        transform: tiltDeg !== 0 ? `rotate(${tiltDeg.toFixed(2)}deg)` : undefined,
        transition: dragging
          ? "none"
          : "left 240ms cubic-bezier(0.22, 1, 0.36, 1), top 240ms cubic-bezier(0.22, 1, 0.36, 1), transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        maxHeight: "calc(100vh - 24px)",
        maxWidth: "calc(100vw - 24px)",
      }}
      className={`studio-panel-solid pointer-events-auto fixed z-[95] flex ${widthClassName} flex-col overflow-hidden rounded-2xl text-left text-xs shadow-2xl ${
        pos ? "kx-origin-menu" : ""
      }`}
    >
      <div
        onPointerDown={handleHeaderPointerDown}
        onPointerMove={handleHeaderPointerMove}
        onPointerUp={endHeaderDrag}
        onPointerCancel={endHeaderDrag}
        style={{ touchAction: "none" }}
        title="Drag header sideways or anywhere to uncover your widget"
        className={`flex shrink-0 items-center justify-between gap-2 border-b border-[var(--st-border)] px-3 py-2 select-none ${
          dragging ? "cursor-grabbing bg-[var(--st-chip-bg)]" : "cursor-grab hover:bg-[var(--st-card-well)]"
        }`}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <DragHandleIcon className="h-3.5 w-3.5 shrink-0 opacity-65" />
          <span className="truncate font-semibold">{title}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full opacity-75 transition hover:bg-[var(--st-chip-bg)] hover:opacity-100"
        >
          <CloseIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">{children}</div>
    </div>,
    host
  );
}
