"use client";

import { useState } from "react";
import { BrainIcon } from "@/components/studio/StudyIcons";
import type { SciencePlanState } from "@/types/studio";

interface StudyAnchorWidgetProps {
  science: SciencePlanState;
  width?: number;
  height?: number;
  filmMode: boolean;
  onUpdate: (patch: Partial<SciencePlanState>) => void;
  onOpenScienceModal: () => void;
}

export function StudyAnchorWidget({
  science,
  width = 440,
  height = 92,
  filmMode,
  onUpdate,
  onOpenScienceModal,
}: StudyAnchorWidgetProps) {
  const [expanded, setExpanded] = useState(false);
  const subjectFontPx = Math.round(
    Math.max(18, Math.min(width * 0.052, height * 0.34))
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] opacity-70">
          Currently Studying
        </span>
        {!filmMode && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="rounded-full border border-[var(--st-border)] px-2 py-0.5 text-[10px] hover:border-[var(--st-accent)]"
            >
              {expanded ? "Compact" : "If-Then / Hook"}
            </button>
            <button
              type="button"
              onClick={onOpenScienceModal}
              aria-label="Open study science methods and analytics"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[var(--st-border)] hover:border-[var(--st-accent)]"
            >
              <BrainIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {filmMode ? (
        <p
          style={{ fontSize: `${subjectFontPx}px` }}
          className="studio-display font-medium leading-snug"
        >
          {science.currentSubject || "Deep Focus Session"}
        </p>
      ) : (
        <input
          type="text"
          value={science.currentSubject}
          onChange={(e) => onUpdate({ currentSubject: e.target.value })}
          aria-label="Currently studying subject or goal"
          placeholder="What are you working on?"
          style={{ fontSize: `${subjectFontPx}px` }}
          className="studio-display w-full rounded-xl border border-transparent bg-transparent px-1 py-0.5 font-medium focus:border-[var(--st-border)] focus:bg-[var(--st-card-well)]"
        />
      )}

      {science.zeigarnikHook && (
        <p className="truncate text-xs opacity-85">
          <span className="font-semibold text-[var(--st-secondary)]">
            Resume hook:
          </span>{" "}
          {science.zeigarnikHook}
        </p>
      )}

      {expanded && !filmMode && (
        <div className="mt-1 flex flex-col gap-2 rounded-2xl border border-dashed border-[var(--st-border)] bg-[var(--st-card-well)] p-2.5 text-xs">
          <div className="space-y-1">
            <label htmlFor="if-cue" className="block text-[10px] uppercase tracking-wider opacity-75">
              If-Then Implementation Intention
            </label>
            <input
              id="if-cue"
              type="text"
              value={science.ifTrigger}
              onChange={(e) => onUpdate({ ifTrigger: e.target.value })}
              placeholder="If [situation/time]..."
              className="w-full rounded-lg border border-[var(--st-border)] bg-[var(--st-card-well)] px-2 py-1 text-xs"
            />
            <input
              type="text"
              aria-label="Then action"
              value={science.thenAction}
              onChange={(e) => onUpdate({ thenAction: e.target.value })}
              placeholder="then I will [concrete action]..."
              className="w-full rounded-lg border border-[var(--st-border)] bg-[var(--st-card-well)] px-2 py-1 text-xs"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="zeigarnik-hook" className="block text-[10px] uppercase tracking-wider opacity-75">
              Zeigarnik Break Bookmark
            </label>
            <input
              id="zeigarnik-hook"
              type="text"
              value={science.zeigarnikHook}
              onChange={(e) => onUpdate({ zeigarnikHook: e.target.value })}
              placeholder="Stopped mid-problem at..."
              className="w-full rounded-lg border border-[var(--st-border)] bg-[var(--st-card-well)] px-2 py-1 text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
}
