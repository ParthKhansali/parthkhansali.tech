"use client";

interface NotesWidgetProps {
  notesText: string;
  onChange: (value: string) => void;
}

export function NotesWidget({ notesText, onChange }: NotesWidgetProps) {
  return (
    <div className="flex flex-1 flex-col gap-1.5">
      <label
        htmlFor="studio-scratchpad"
        className="text-[10px] font-semibold uppercase tracking-[0.16em] opacity-70"
      >
        Scratchpad & Active Recall
      </label>
      <textarea
        id="studio-scratchpad"
        value={notesText}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Jot key ideas, distractions to park, or recall summaries..."
        className="min-h-[120px] flex-1 resize-none rounded-2xl border border-[var(--st-border)] bg-black/20 p-2.5 text-xs leading-relaxed"
      />
    </div>
  );
}
