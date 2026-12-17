"use client";

import { useState } from "react";
import { NumericDraftInput } from "@/components/studio/NumericDraftInput";
import { CompanionEmptyState } from "@/components/studio/StudioStates";
import { CheckIcon, PinIcon, PlusIcon, TrashIcon } from "@/components/studio/StudyIcons";
import type { CompanionId, TaskItem } from "@/types/studio";

interface TasksWidgetProps {
  tasks: TaskItem[];
  activeTaskId: string | null;
  companionId: CompanionId;
  customCompanionUrl: string | null;
  filmMode: boolean;
  onAddTask: (
    title: string,
    priority: TaskItem["priority"],
    estimatedPomos: number
  ) => void;
  onToggleDone: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onPinTask: (id: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (taskId: string, subId: string) => void;
}

export function TasksWidget({
  tasks,
  activeTaskId,
  companionId,
  customCompanionUrl,
  filmMode,
  onAddTask,
  onToggleDone,
  onDeleteTask,
  onPinTask,
  onAddSubtask,
  onToggleSubtask,
}: TasksWidgetProps) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TaskItem["priority"]>("medium");
  const [estPomos, setEstPomos] = useState(2);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [subTitle, setSubTitle] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTask(title, priority, estPomos);
    setTitle("");
  };

  return (
    <div className="flex flex-col gap-2.5 text-xs">
      {!filmMode && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
          <div className="flex gap-1.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="New study task"
              placeholder="Add task or chapter..."
              className="min-w-0 flex-1 rounded-xl border border-[var(--st-border)] bg-[var(--st-card-well)] px-2.5 py-1.5 text-xs placeholder:text-[var(--st-ink-muted)]"
            />
            <button
              type="submit"
              aria-label="Add task"
              className="studio-btn studio-btn-primary studio-sketch-btn !min-h-8 shrink-0 !px-2.5"
            >
              <PlusIcon className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] opacity-85">
            <div className="flex gap-1">
              {(["high", "medium", "low"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`rounded-full px-2 py-0.5 capitalize transition-colors ${
                    priority === p
                      ? "bg-[var(--st-accent)] text-[var(--st-on-accent)] font-semibold"
                      : "bg-[var(--st-chip-bg)]"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-1">
              <span>Est</span>
              <NumericDraftInput
                min={1}
                max={48}
                value={estPomos}
                onCommit={setEstPomos}
                className="w-10 rounded-lg border border-[var(--st-border)] bg-[var(--st-card-well)] px-1 py-0.5 text-center"
              />
              <span>blocks</span>
            </label>
          </div>
        </form>
      )}

      {tasks.length === 0 ? (
        <CompanionEmptyState
          companionId={companionId}
          customUrl={customCompanionUrl}
          title="No tasks yet"
          hint="Add your next study block above and pin it on screen."
        />
      ) : (
        <ul className="flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-1">
          {tasks.map((task) => {
            const isPinned = task.id === activeTaskId;
            const isExpanded = expandedTaskId === task.id;
            return (
              <li
                key={task.id}
                className={`rounded-2xl border p-2 transition-colors ${
                  isPinned
                    ? "border-[var(--st-accent)] bg-[var(--st-accent)]/12"
                    : "border-dashed border-[var(--st-border)] bg-[var(--st-card-well)]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleDone(task.id)}
                    aria-label={`Mark ${task.title} as ${
                      task.completed ? "incomplete" : "complete"
                    }`}
                    className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      task.completed
                        ? "border-[var(--st-accent)] bg-[var(--st-accent)] text-[var(--st-on-accent)]"
                        : "border-[var(--st-border)]"
                    }`}
                  >
                    {task.completed && <CheckIcon className="h-3 w-3" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedTaskId(isExpanded ? null : task.id)
                      }
                      className={`text-left font-medium leading-snug ${
                        task.completed ? "line-through opacity-55" : ""
                      }`}
                    >
                      {task.title}
                    </button>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] opacity-70">
                      <span
                        className={`rounded-full border px-1.5 py-0.2 font-medium capitalize ${
                          task.priority === "high"
                            ? "border-rose-500/40 bg-rose-500/15"
                            : task.priority === "medium"
                            ? "border-amber-500/40 bg-amber-500/15"
                            : "border-emerald-500/40 bg-emerald-500/15"
                        }`}
                      >
                        {task.priority}
                      </span>
                      <span>
                        {task.completedPomos}/{task.estimatedPomos} blocks
                      </span>
                      {task.subtasks.length > 0 && (
                        <span>
                          {task.subtasks.filter((s) => s.done).length}/
                          {task.subtasks.length} steps
                        </span>
                      )}
                    </div>
                  </div>

                  {!filmMode && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onPinTask(task.id)}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] transition-colors ${
                          isPinned
                            ? "bg-[var(--st-accent)] text-[var(--st-on-accent)] font-semibold"
                            : "bg-[var(--st-chip-bg)] hover:border-[var(--st-accent)]"
                        }`}
                      >
                        <PinIcon pinned={isPinned} className="h-3 w-3" />
                        <span>{isPinned ? "Pinned" : "Pin"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full opacity-60 hover:bg-[var(--st-chip-bg)] hover:opacity-100"
                      >
                        <TrashIcon className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>

                {isExpanded && (
                  <div className="mt-2 space-y-1 border-t border-[var(--st-border)] pt-2 pl-5">
                    {task.subtasks.map((sub) => (
                      <label
                        key={sub.id}
                        className="flex cursor-pointer items-center gap-1.5 text-[11px]"
                      >
                        <input
                          type="checkbox"
                          checked={sub.done}
                          onChange={() => onToggleSubtask(task.id, sub.id)}
                        />
                        <span className={sub.done ? "line-through opacity-55" : ""}>
                          {sub.title}
                        </span>
                      </label>
                    ))}
                    {!filmMode && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!subTitle.trim()) return;
                          onAddSubtask(task.id, subTitle);
                          setSubTitle("");
                        }}
                        className="flex gap-1 pt-1"
                      >
                        <input
                          type="text"
                          value={subTitle}
                          onChange={(e) => setSubTitle(e.target.value)}
                          placeholder="Add subtask..."
                          className="min-w-0 flex-1 rounded-lg border border-[var(--st-border)] bg-[var(--st-card-well)] px-2 py-0.5 text-[11px]"
                        />
                        <button
                          type="submit"
                          className="shrink-0 rounded-lg bg-[var(--st-chip-bg)] px-2 py-0.5 text-[11px]"
                        >
                          Add
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
