"use client";

import clsx from "clsx";
import { CalendarClock, CalendarPlus, Flag, MessageSquare, StickyNote, Trash2 } from "lucide-react";
import { CheckCircle, EventIcon, IconButton } from "@/components/ui/primitives";
import { dueLabel, scheduleLabel, type DueTone } from "@/lib/tasks";
import type { DateKey, Project, Task } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { deleteTask, planTask, toggleTask } from "./task-actions";

const TONE: Record<DueTone, string> = {
  late: "text-now",
  today: "text-accent",
  soon: "text-muted",
  later: "text-faint",
};

export function TaskRow({
  task,
  project,
  showProject,
  today,
  nowMinutes,
  flashing,
}: {
  task: Task;
  project?: Project;
  showProject?: boolean;
  today: DateKey;
  nowMinutes: number;
  flashing?: boolean;
}) {
  const scheduled = usePlanner((s) => (task.done ? null : scheduleLabel(s.events, task.id, today)));
  const due = task.due && !task.done ? dueLabel(task.due, today) : null;

  const comments = task.comments?.length ?? 0;
  const hasMeta = due || scheduled || (showProject && project) || task.notes || comments > 0;

  return (
    <li
      data-color={project?.color ?? "indigo"}
      data-task-id={task.id}
      className={clsx(
        "group relative flex items-start gap-3 rounded-lg px-2 py-2 transition hover:bg-subtle/70",
        flashing && "animate-flash-bg",
      )}
    >
      <CheckCircle
        checked={task.done}
        onToggle={() => toggleTask(task)}
        label={task.done ? "Marquer comme à faire" : "Marquer comme terminée"}
        className="mt-px"
      />

      <button
        type="button"
        onClick={() => useUI.getState().setTaskEditor(task.id)}
        className="min-w-0 flex-1 text-left"
      >
        <span
          className={clsx(
            "block text-[14px] leading-snug",
            task.done ? "text-faint line-through decoration-faint/60" : "text-fg",
          )}
        >
          {task.title}
        </span>
        {hasMeta && (
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px]">
            {due && (
              <span className={clsx("inline-flex items-center gap-1", TONE[due.tone])}>
                <Flag className="size-3" />
                {due.label}
              </span>
            )}
            {scheduled && (
              <span className="inline-flex items-center gap-1 text-muted">
                <CalendarClock className="size-3" />
                {scheduled}
              </span>
            )}
            {showProject && project && (
              <span className="ev-text inline-flex items-center gap-1">
                <EventIcon icon={project.icon} className="size-3" />
                {project.title}
              </span>
            )}
            {task.notes && (
              <span className="inline-flex min-w-0 items-center gap-1 text-faint">
                <StickyNote className="size-3 shrink-0" />
                <span className="max-w-[16rem] truncate">{task.notes}</span>
              </span>
            )}
            {comments > 0 && (
              <span
                className="inline-flex items-center gap-1 text-faint tabular-nums"
                title={`${comments} commentaire${comments > 1 ? "s" : ""}`}
              >
                <MessageSquare className="size-3" />
                {comments}
              </span>
            )}
          </span>
        )}
      </button>

      <div className="flex shrink-0 items-center opacity-100 transition sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
        {!task.done && (
          <IconButton label="Planifier dans le calendrier" onClick={() => planTask(task, { today, nowMinutes })} className="size-7">
            <CalendarPlus className="size-3.5" />
          </IconButton>
        )}
        <IconButton label="Supprimer" onClick={() => deleteTask(task)} className="hidden size-7 hover:!text-now sm:inline-flex">
          <Trash2 className="size-3.5" />
        </IconButton>
      </div>
    </li>
  );
}
