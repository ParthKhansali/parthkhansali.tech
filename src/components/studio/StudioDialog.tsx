"use client";

import { useEffect, useId, useRef } from "react";
import { CloseIcon } from "@/components/studio/StudyIcons";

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

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      // Cast newly shipped closedby attribute cleanly for React TS
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={onClose}
      className="studio-dialog"
    >
      <div className="flex max-h-[88vh] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-[var(--st-border)] px-6 py-4">
          <div>
            <h2 id={titleId} className="studio-display text-2xl font-semibold">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs opacity-75">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="studio-btn !min-h-9 !w-9 !p-0"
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
