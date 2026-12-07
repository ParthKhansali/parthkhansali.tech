"use client";

import { useState } from "react";
import { CompanionScene } from "@/components/studio/companions/CompanionScene";
import { CoffeeBowlIcon } from "@/components/studio/StudyIcons";
import { StudioDialog } from "@/components/studio/StudioDialog";
import type { CompanionId } from "@/types/studio";

interface ActiveRecallModalProps {
  open: boolean;
  companionId: CompanionId;
  customCompanionUrl: string | null;
  subject: string;
  durationSeconds: number;
  initialHook: string;
  onSubmit: (recallNote: string, zeigarnikHook: string) => void;
  onSkip: () => void;
  onOpenFoodSupport?: () => void;
}

export function ActiveRecallModal({
  open,
  companionId,
  customCompanionUrl,
  subject,
  durationSeconds,
  initialHook,
  onSubmit,
  onSkip,
  onOpenFoodSupport,
}: ActiveRecallModalProps) {
  const [recallNote, setRecallNote] = useState("");
  const [hook, setHook] = useState(initialHook);

  const mins = Math.max(1, Math.round(durationSeconds / 60));

  return (
    <StudioDialog
      open={open}
      onClose={onSkip}
      title="Block Complete: 60-Second Recall"
      subtitle={`${mins} minutes logged on ${subject}. Pull three takeaways from memory before stepping away.`}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(recallNote, hook);
          setRecallNote("");
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex items-center gap-4 rounded-2xl border border-[var(--st-border)] bg-black/20 p-3">
          <CompanionScene
            companionId={companionId}
            state="celebrate"
            size={72}
            customUrl={customCompanionUrl}
          />
          <p className="text-xs leading-relaxed opacity-85">
            Active retrieval cements memory far better than passive rereading, and
            leaving a deliberate Zeigarnik bookmark makes returning from break effortless.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="recall-dump" className="block text-xs font-semibold">
            Retrieval Brain Dump (without checking notes)
          </label>
          <textarea
            id="recall-dump"
            rows={4}
            value={recallNote}
            onChange={(e) => setRecallNote(e.target.value)}
            placeholder="1. Core formula or concept...&#10;2. What confused me...&#10;3. Next step..."
            className="w-full rounded-2xl border border-[var(--st-border)] bg-black/25 p-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="zeigarnik-save" className="block text-xs font-semibold">
            Zeigarnik Break Bookmark (where are you pausing mid-thought?)
          </label>
          <input
            id="zeigarnik-save"
            type="text"
            value={hook}
            onChange={(e) => setHook(e.target.value)}
            placeholder="e.g., Halfway through Lemma 2 proof..."
            className="w-full rounded-xl border border-[var(--st-border)] bg-black/25 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {onOpenFoodSupport ? (
            <button
              type="button"
              onClick={onOpenFoodSupport}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium opacity-75 transition-opacity hover:opacity-100 hover:text-[var(--st-secondary)]"
            >
              <CoffeeBowlIcon className="h-3.5 w-3.5 text-[var(--st-secondary)]" />
              <span>Finished strong? Treat Parth to ₹30 chai/momos</span>
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button type="button" onClick={onSkip} className="studio-btn">
              Skip &amp; Save Time
            </button>
            <button type="submit" className="studio-btn studio-btn-primary">
              Save Recall &amp; Log Block
            </button>
          </div>
        </div>
      </form>
    </StudioDialog>
  );
}
