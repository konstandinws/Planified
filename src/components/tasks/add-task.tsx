"use client";

import { CornerDownLeft, Flag, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Kbd } from "@/components/ui/primitives";
import { parseTaskInput } from "@/lib/quick-add";
import { dueLabel } from "@/lib/tasks";
import type { DateKey } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";

export const TASK_ADD_ID = "task-add";

/** Inline "add a task" row. Understands dates: « Rendre le rapport vendredi ». */
export function AddTask({
  today,
  projectId,
  defaultDue,
  placeholder,
}: {
  today: DateKey;
  projectId?: string;
  defaultDue?: DateKey;
  placeholder: string;
}) {
  const [text, setText] = useState("");
  const parsed = text.trim() ? parseTaskInput(text, today) : null;
  const due = parsed?.due ?? defaultDue;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!parsed?.title) return;
    const task = usePlanner.getState().addTask({ title: parsed.title, projectId, due });
    useUI.getState().flash(task.id);
    setText("");
  };

  return (
    <form onSubmit={submit}>
      <label className="group flex h-10 items-center gap-3 rounded-lg px-2 transition focus-within:bg-subtle/70 hover:bg-subtle/50">
        <Plus className="size-[18px] shrink-0 text-accent" strokeWidth={2.2} />
        <input
          id={TASK_ADD_ID}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setText("");
              e.currentTarget.blur();
            }
          }}
          autoComplete="off"
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-faint"
        />
        {parsed?.title && (
          <span className="flex shrink-0 items-center gap-2">
            {parsed.due && (
              <span className="inline-flex items-center gap-1 text-[11.5px] text-accent">
                <Flag className="size-3" />
                {dueLabel(parsed.due, today).label}
              </span>
            )}
            <Kbd className="hidden sm:inline-flex">
              <CornerDownLeft className="size-3" />
            </Kbd>
          </span>
        )}
      </label>
    </form>
  );
}
