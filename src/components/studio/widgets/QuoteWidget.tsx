"use client";

import { useState } from "react";

interface QuoteWidgetProps {
  quotes: string[];
  activeIndex: number;
  width?: number;
  height?: number;
  filmMode: boolean;
  onNext: () => void;
  onSaveCustom: (quote: string) => void;
}

export function QuoteWidget({
  quotes,
  activeIndex,
  width = 390,
  height = 76,
  filmMode,
  onNext,
  onSaveCustom,
}: QuoteWidgetProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const current = quotes[activeIndex % Math.max(1, quotes.length)] ?? "";
  const quoteFontPx = Math.round(
    Math.max(14, Math.min(width * 0.042, height * 0.3))
  );

  return (
    <div
      data-widget-visual="true"
      className="group/q flex flex-col items-end gap-1 text-right max-md:items-start max-md:text-left"
    >
      {!editing ? (
        <>
          <p
            style={{ fontSize: `${quoteFontPx}px` }}
            className="studio-display studio-text-shadow font-medium italic leading-snug opacity-90"
          >
            {current}
          </p>
          {!filmMode && (
            <div className="hidden items-center gap-2 text-[10px] opacity-0 transition-opacity md:flex group-hover/q:opacity-100 focus-within:opacity-100">
              <button
                type="button"
                onClick={onNext}
                className="studio-sketch-btn bg-[var(--st-chip-bg)] px-2 py-0.5 hover:border-[var(--st-accent)]"
              >
                Next
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(current);
                  setEditing(true);
                }}
                className="studio-sketch-btn bg-[var(--st-chip-bg)] px-2 py-0.5 hover:border-[var(--st-accent)]"
              >
                Edit
              </button>
            </div>
          )}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) onSaveCustom(draft.trim());
            setEditing(false);
          }}
          className="flex max-w-full gap-1.5"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Custom study quote"
            className="min-w-0 flex-1 rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-2.5 py-1 text-xs"
          />
          <button
            type="submit"
            className="studio-btn studio-btn-primary !min-h-7 shrink-0 !px-3 text-xs"
          >
            Save
          </button>
        </form>
      )}
    </div>
  );
}
