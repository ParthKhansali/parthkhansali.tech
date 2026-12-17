"use client";

import { CompanionScene } from "@/components/studio/companions/CompanionScene";
import { COMPANION_ROSTER } from "@/lib/studio/presets";
import type {
  CompanionId,
  CompanionState,
  HydrationVitality,
  TimerPhase,
} from "@/types/studio";

interface CompanionWidgetProps {
  companionId: CompanionId;
  customCompanionUrl: string | null;
  phase: TimerPhase;
  running: boolean;
  filmMode: boolean;
  hydrationVitality?: HydrationVitality;
  evolutionStage?: 1 | 2 | 3;
  unlockedSpiritIds?: string[];
  onSelectCompanion: (id: CompanionId) => void;
}

export function CompanionWidget({
  companionId,
  customCompanionUrl,
  phase,
  running,
  filmMode,
  hydrationVitality,
  evolutionStage,
  unlockedSpiritIds,
  onSelectCompanion,
}: CompanionWidgetProps) {
  void unlockedSpiritIds;
  const active =
    COMPANION_ROSTER.find((c) => c.id === companionId) ?? COMPANION_ROSTER[0];
  const state: CompanionState =
    phase !== "focus" ? "break" : running ? "focus" : "paused";

  const statusLine =
    state === "break"
      ? "Resting and recharging between rounds"
      : state === "focus"
      ? "Studying right beside you"
      : "Ready when you hit start";

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <CompanionScene
        companionId={companionId}
        state={state}
        size={96}
        customUrl={customCompanionUrl}
        hydrationVitality={hydrationVitality}
        evolutionStage={evolutionStage}
        showTree
      />
      <div>
        <p className="studio-display text-lg font-semibold leading-tight">
          {active?.name}
        </p>
        <p className="text-[11px] opacity-75">{statusLine}</p>
      </div>

      {!filmMode && (
        <div className="flex flex-wrap justify-center gap-1 pt-1">
          {COMPANION_ROSTER.filter((c) => {
            if (c.id === "custom" && !customCompanionUrl) return false;
            return true;
          }).map((comp) => (
              <button
                key={comp.id}
                type="button"
                onClick={() => onSelectCompanion(comp.id)}
                className={`rounded-full border px-2 py-0.5 text-[10px] transition-colors ${
                  companionId === comp.id
                    ? "border-[var(--st-accent)] bg-[var(--st-accent)] text-[var(--st-on-accent)] font-semibold"
                    : "border-[var(--st-border)] opacity-75 hover:opacity-100"
                }`}
              >
                {comp.name}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
