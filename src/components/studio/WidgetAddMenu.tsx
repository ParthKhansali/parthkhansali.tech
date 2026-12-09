"use client";

import { PlusIcon } from "@/components/studio/StudyIcons";
import { WIDGET_BLUEPRINTS, type WidgetBlueprint } from "@/lib/studio/widgetRegistry";
import type { WidgetLayoutItem } from "@/types/studio";

interface WidgetAddMenuProps {
  widgets: WidgetLayoutItem[];
  onAddBlueprint: (templateId: string) => void;
  onClose?: () => void;
}

const GROUPS: Array<{ id: WidgetBlueprint["category"]; label: string }> = [
  { id: "timer", label: "Timers & Countdowns" },
  { id: "clock", label: "Clocks & Timezones" },
  { id: "utility", label: "Workspace Panels" },
];

export function WidgetAddMenu({
  widgets,
  onAddBlueprint,
  onClose,
}: WidgetAddMenuProps) {
  return (
    <div
      role="dialog"
      aria-label="Add widget to canvas"
      className="studio-panel-solid flex max-h-[min(70vh,28rem)] w-[min(90vw,20rem)] flex-col gap-3 overflow-y-auto rounded-2xl p-3 text-left text-xs shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <div>
          <p className="text-[11px] font-semibold text-[var(--st-ink)]">Add Widget</p>
          <p className="text-[10px] opacity-65">
            Create multiple independent timers, clocks, or notes
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] hover:bg-white/20"
          >
            Done
          </button>
        )}
      </div>

      {GROUPS.map((group) => {
        const items = WIDGET_BLUEPRINTS.filter((b) => b.category === group.id);
        return (
          <div key={group.id} className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] opacity-60">
              {group.label}
            </p>
            <div className="space-y-1">
              {items.map((bp) => {
                const existing = !bp.allowMultiple
                  ? widgets.find((w) => w.kind === bp.kind)
                  : undefined;
                const activeSingleton = Boolean(existing?.visible);
                return (
                  <button
                    key={bp.templateId}
                    type="button"
                    onClick={() => {
                      onAddBlueprint(bp.templateId);
                      onClose?.();
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/8 bg-black/25 px-2.5 py-2 text-left transition-colors hover:border-[var(--st-accent)]/60 hover:bg-white/[0.08]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[var(--st-ink)]">
                        {bp.title}
                      </p>
                      <p className="truncate text-[10px] opacity-65">{bp.description}</p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        activeSingleton
                          ? "bg-white/12 text-white/75"
                          : "bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                      }`}
                    >
                      {activeSingleton ? (
                        "Active"
                      ) : (
                        <>
                          <PlusIcon className="h-3 w-3" />
                          <span>{existing ? "Show" : "Add"}</span>
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
