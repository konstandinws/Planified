"use client";

import clsx from "clsx";
import { ArrowRight, CalendarClock, ChevronRight, Inbox } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { EventIcon, ProgressRing } from "@/components/ui/primitives";
import { placeTask, taskDragItem } from "@/components/tasks/task-actions";
import { dueLabel, progressOf, scheduleLabel } from "@/lib/tasks";
import type { DateKey, Project, Task } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";

const byDueThenCreation = (a: Task, b: Task) =>
  (a.due ?? "9999").localeCompare(b.due ?? "9999") || a.createdAt - b.createdAt;

/**
 * Open tasks, ready to go on the calendar: drag one onto the grid,
 * or click it to drop it in the next free slot of the selected day.
 */
export function TaskTray({
  selectedDate,
  today,
  nowMinutes,
}: {
  selectedDate: DateKey;
  today: DateKey;
  nowMinutes: number;
}) {
  const tasks = usePlanner((s) => s.tasks);
  const projects = usePlanner((s) => s.projects);
  const events = usePlanner((s) => s.events);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());

  const groups = useMemo(() => {
    const open = tasks.filter((t) => !t.done);
    return [
      { id: "inbox", project: undefined, tasks: open.filter((t) => !t.projectId).sort(byDueThenCreation) },
      ...projects.map((p) => ({
        id: p.id,
        project: p as Project | undefined,
        // Sub-tasks keep their order: they're usually steps.
        tasks: open.filter((t) => t.projectId === p.id).sort((a, b) => a.createdAt - b.createdAt),
      })),
    ].filter((g) => g.tasks.length > 0);
  }, [tasks, projects]);

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (groups.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-[12px] leading-relaxed text-faint">
        Aucune tâche ouverte.
        <Link href="/taches" className="mt-1.5 flex items-center justify-center gap-1 font-medium text-accent hover:underline">
          Ajouter des tâches <ArrowRight className="size-3" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {groups.map((g) => {
        const open = !collapsed.has(g.id);
        return (
          <section key={g.id} data-color={g.project?.color ?? "amber"}>
            <button
              type="button"
              onClick={() => toggle(g.id)}
              aria-expanded={open}
              className="flex w-full items-center gap-2 rounded-md px-1 py-1 text-left text-[12px] font-medium text-muted transition hover:text-fg"
            >
              <ChevronRight className={clsx("size-3 shrink-0 text-faint transition", open && "rotate-90")} />
              {g.project ? (
                <EventIcon icon={g.project.icon} className="ev-text size-3.5 shrink-0" />
              ) : (
                <Inbox className="size-3.5 shrink-0" />
              )}
              <span className="min-w-0 flex-1 truncate">{g.project?.title ?? "À faire"}</span>
              {g.project ? (
                <ProgressRing value={progressOf(tasks, g.project.id).ratio} size={13} />
              ) : (
                <span className="font-mono text-[11px] text-faint tabular-nums">{g.tasks.length}</span>
              )}
            </button>

            {open && (
              <ul className="mt-0.5 space-y-px">
                {g.tasks.map((t) => (
                  <TrayItem
                    key={t.id}
                    task={t}
                    today={today}
                    scheduled={scheduleLabel(events, t.id, today)}
                    onPlace={() => placeTask(t, { date: selectedDate, today, nowMinutes })}
                  />
                ))}
              </ul>
            )}
          </section>
        );
      })}
      <p className="px-1 text-[11.5px] leading-relaxed text-faint">
        Glisse une tâche sur le calendrier, ou clique pour la placer au prochain créneau libre.
      </p>
    </div>
  );
}

function TrayItem({
  task,
  today,
  scheduled,
  onPlace,
}: {
  task: Task;
  today: DateKey;
  scheduled: string | null;
  onPlace: () => void;
}) {
  const due = task.due ? dueLabel(task.due, today) : null;
  let meta: ReactNode = null;
  if (scheduled) {
    meta = (
      <span title={`Planifiée : ${scheduled}`} className="shrink-0 text-faint">
        <CalendarClock className="size-3.5" />
      </span>
    );
  } else if (due) {
    meta = (
      <span
        className={clsx(
          "shrink-0 text-[11px]",
          due.tone === "late" ? "text-now" : due.tone === "today" ? "text-accent" : "text-faint",
        )}
      >
        {due.tone === "late" ? "En retard" : due.label}
      </span>
    );
  }

  return (
    <li
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "copy";
        e.dataTransfer.setData("text/plain", task.title);
        useUI.getState().setDragItem(taskDragItem(task));
      }}
      onDragEnd={() => useUI.getState().setDragItem(null)}
      className="cursor-grab rounded-md transition hover:bg-subtle active:cursor-grabbing"
    >
      <button
        type="button"
        onClick={onPlace}
        title="Placer au prochain créneau libre (ou glisser sur le calendrier)"
        className={clsx(
          "flex w-full min-w-0 items-center gap-2 py-1.5 pr-1.5 pl-6 text-left text-[13px]",
          scheduled ? "text-muted" : "text-fg",
        )}
      >
        <span className="size-3 shrink-0 rounded-full border-[1.5px] border-[var(--ev)] opacity-70" />
        <span className="min-w-0 flex-1 truncate">{task.title}</span>
        {meta}
      </button>
    </li>
  );
}
