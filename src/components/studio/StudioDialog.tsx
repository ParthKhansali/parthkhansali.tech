"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CloseIcon, DragHandleIcon } from "@/components/studio/StudyIcons";
import { createVelocityTracker, rubberBandValue } from "@/lib/kinetic";

interface StudioDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  noBodyPadding?: boolean;
  children: React.ReactNode;
}

export function StudioDialog({
  open,
  onClose,
  title,
  subtitle,
  noBodyPadding = false,
  children,
}: StudioDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    initDx: number;
    initDy: number;
    minDx: number;
    maxDx: number;
    minDy: number;
    maxDy: number;
  } | null>(null);

  const [offsetState, setOffsetState] = useState<{
    sessionOpen: boolean;
    dx: number;
    dy: number;
  }>({ sessionOpen: false, dx: 0, dy: 0 });
  const [dragging, setDragging] = useState(false);
  const [tiltDeg, setTiltDeg] = useState(0);
  const velRef = useRef(createVelocityTracker(2.6));

  const activeOffset =
    open && offsetState.sessionOpen
      ? { dx: offsetState.dx, dy: offsetState.dy }
      : { dx: 0, dy: 0 };

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }
    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [open]);

  // Safari fallback for declarative closedby="any" light-dismiss
  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const handleClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) {
        dialog.close();
      }
    };

    dialog.addEventListener("click", handleClick);
    return () => dialog.removeEventListener("click", handleClick);
  }, [open]);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement | null)?.closest("button")) return;
    const dialog = dialogRef.current;
    if (!dialog || typeof window === "undefined" || window.innerWidth < 640) return;
    e.preventDefault();

    const rect = dialog.getBoundingClientRect();
    const curDx = activeOffset.dx;
    const curDy = activeOffset.dy;
    const baseLeft = rect.left - curDx;
    const baseTop = rect.top - curDy;
    const margin = 10;

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      initDx: curDx,
      initDy: curDy,
      minDx: margin - baseLeft,
      maxDx: Math.max(margin - baseLeft, window.innerWidth - margin - rect.width - baseLeft),
      minDy: margin - baseTop,
      maxDy: Math.max(margin - baseTop, window.innerHeight - margin - rect.height - baseTop),
    };
    velRef.current.reset();
    velRef.current.sample(e.clientX);
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const rawDx = d.initDx + (e.clientX - d.startX);
    const rawDy = d.initDy + (e.clientY - d.startY);
    setTiltDeg(velRef.current.sample(e.clientX));
    setOffsetState({
      sessionOpen: true,
      dx: rubberBandValue(rawDx, d.minDx, d.maxDx, 30),
      dy: rubberBandValue(rawDy, d.minDy, d.maxDy, 30),
    });
  };

  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    setTiltDeg(0);
    velRef.current.reset();
    setOffsetState((prev) => ({
      sessionOpen: prev.sessionOpen,
      dx: Math.max(d.minDx, Math.min(d.maxDx, prev.dx)),
      dy: Math.max(d.minDy, Math.min(d.maxDy, prev.dy)),
    }));
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
  };

  const handleClose = () => {
    setOffsetState({ sessionOpen: false, dx: 0, dy: 0 });
    onClose();
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      // Cast newly shipped closedby attribute cleanly for React TS
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={handleClose}
      style={{
        transform:
          activeOffset.dx !== 0 || activeOffset.dy !== 0 || tiltDeg !== 0
            ? `translate3d(${Math.round(activeOffset.dx)}px, ${Math.round(activeOffset.dy)}px, 0) rotate(${tiltDeg.toFixed(2)}deg)`
            : undefined,
        transition: dragging ? "none" : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className="studio-dialog"
    >
      <div className="flex max-h-[88vh] flex-col">
        <header
          onPointerDown={handleHeaderPointerDown}
          onPointerMove={handleHeaderPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          style={{ touchAction: "none" }}
          title="Drag header to move dialog aside and inspect widgets underneath"
          className={`flex items-start justify-between gap-4 border-b border-[var(--st-border)] px-6 py-4 select-none ${
            dragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          <div className="flex min-w-0 items-start gap-2.5">
            <DragHandleIcon className="mt-1.5 h-4 w-4 shrink-0 opacity-55" />
            <div>
              <h2 id={titleId} className="studio-display text-2xl font-semibold">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-0.5 text-xs opacity-75">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={`Close ${title}`}
            className="studio-btn !min-h-9 !w-9 shrink-0 !p-0"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </header>
        <div
          className={`flex-1 overflow-y-auto ${
            noBodyPadding ? "p-0" : "px-6 py-5"
          }`}
        >
          {open ? children : null}
        </div>
      </div>
    </dialog>
  );
}
