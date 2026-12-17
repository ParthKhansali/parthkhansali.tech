"use client";

interface NotesWidgetProps {
  widgetId: string;
  notesText: string;
  onChange: (value: string) => void;
}

export function NotesWidget({ widgetId, notesText, onChange }: NotesWidgetProps) {
  const inputId = `studio-scratchpad-${widgetId}`;
  return (
    <div className="flex flex-1 flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="text-[10px] font-semibold uppercase tracking-[0.16em] opacity-75"
      >
        Scratchpad &amp; Active Recall
      </label>
      <textarea
        id={inputId}
        value={notesText}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Jot key ideas, distractions to park, or recall summaries..."
        className="studio-paper-ruled min-h-[112px] flex-1 resize-none rounded-2xl border border-[var(--st-border)] py-2 pr-3 pl-8 text-xs leading-[24px] focus:border-[var(--st-accent)]"
      />
    </div>
  );
}
