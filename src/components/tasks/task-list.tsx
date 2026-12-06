"use client";

import clsx from "clsx";
import { ChevronRight, Pencil } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { EventIcon, IconButton } from "@/components/ui/primitives";
import { progressOf, projectIdOf, tasksOf } from "@/lib/tasks";
import type { DateKey, Project, Task, TaskListId } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { AddTask } from "./add-task";
import { TaskRow } from "./task-row";

/** Inbox, Today, or a project's sub-tasks. */
export function TaskList({
  list,
  today,
  nowMinutes,
}: {
  list: TaskListId;
  today: DateKey;
  nowMinutes: number;
}) {
  const tasks = usePlanner((s) => s.tasks);
  const projects = usePlanner((s) => s.projects);
  const flashId = useUI((s) => s.flashId);
  const [showDone, setShowDone] = useState(false);

  const projectId = projectIdOf(list);
  const project = projects.find((p) => p.id === projectId);
  const { open, done } = useMemo(() => tasksOf(tasks, list, today), [tasks, list, today]);
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  useEffect(() => {
    if (!flashId) return;
    document.querySelector(`[data-task-id="${flashId}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [flashId]);

  const late = list === "today" ? open.filter((t) => (t.due ?? today) < today) : [];
  const main = list === "today" ? open.filter((t) => t.due === today) : open;

  const row = (t: Task) => (
    <TaskRow
      key={t.id}
      task={t}
      project={t.projectId ? projectById.get(t.projectId) : undefined}
      showProject={list === "today"}
      today={today}
      nowMinutes={nowMinutes}
      flashing={flashId === t.id}
    />
  );

  return (
    <div>
      {project ? (
        <ProjectHeader project={project} tasks={tasks} />
      ) : (
        <p className="mb-5 text-[13px] text-muted">
          {list === "today"
            ? "Les tâches à rendre aujourd'hui, et celles en retard."
            : "Les tâches qui ne font partie d'aucun projet."}
        </p>
      )}

      {late.length > 0 && (
        <Group title="En retard" tone="late" count={late.length}>
          {late.map(row)}
        </Group>
      )}

      <Group title={late.length > 0 ? "Aujourd'hui" : undefined} count={main.length}>
        {main.map(row)}
      </Group>

      <AddTask
        today={today}
        projectId={projectId ?? undefined}
        defaultDue={list === "today" ? today : undefined}
        placeholder={
          project
            ? "Ajouter une sous-tâche…"
            : "Ajouter une tâche…  ex. « Rendre le rapport vendredi »"
        }
      />

      {open.length === 0 && done.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-line px-4 py-8 text-center text-[13px] leading-relaxed text-faint">
          {project
            ? "Découpe ce projet en petites étapes : une sous-tâche par ligne, Entrée pour valider."
            : list === "today"
              ? "Rien à rendre aujourd'hui."
              : "Rien à faire pour l'instant. Ajoute ta première tâche ci-dessus."}
        </p>
      )}

      {done.length > 0 && (
        <div className="mt-6">
          <button
            type="button"
            onClick={() => setShowDone((v) => !v)}
            className="flex items-center gap-1.5 px-2 text-[12px] font-medium text-faint transition hover:text-muted"
          >
            <ChevronRight className={clsx("size-3.5 transition", showDone && "rotate-90")} />
            Terminées · {done.length}
          </button>
          {showDone && <ul className="mt-1 space-y-px">{done.map(row)}</ul>}
        </div>
      )}
    </div>
  );
}

function Group({
  title,
  tone,
  count,
  children,
}: {
  title?: string;
  tone?: "late";
  count: number;
  children: ReactNode;
}) {
  if (!count && title) return null;
  return (
    <section className={clsx(title && "mb-4")}>
      {title && (
        <h3
          className={clsx(
            "mb-1 px-2 text-[12px] font-medium",
            tone === "late" ? "text-now" : "text-muted",
          )}
        >
          {title} <span className="font-mono text-faint tabular-nums">{count}</span>
        </h3>
      )}
      <ul className="space-y-px">{children}</ul>
    </section>
  );
}

function ProjectHeader({ project, tasks }: { project: Project; tasks: Task[] }) {
  const progress = progressOf(tasks, project.id);
  const percent = Math.round(progress.ratio * 100);
  return (
    <div data-color={project.color} className="mb-6">
      <div className="flex items-start gap-3">
        <span className="ev-soft ev-text flex size-10 shrink-0 items-center justify-center rounded-xl">
          <EventIcon icon={project.icon} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          {project.notes ? (
            <p className="text-[13px] leading-relaxed whitespace-pre-line text-muted">{project.notes}</p>
          ) : (
            <p className="text-[13px] text-faint">Aucune description.</p>
          )}
        </div>
        <IconButton
          label="Modifier le projet"
          onClick={() => useUI.getState().setProjectEditor({ mode: "edit", project })}
          className="-mt-1"
        >
          <Pencil className="size-3.5" />
        </IconButton>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-subtle">
          <div
            className="ev-dot h-full rounded-full transition-[width] duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>
        <span className="shrink-0 font-mono text-[12px] text-muted tabular-nums">
          {progress.done}/{progress.total} · {percent}%
        </span>
      </div>
    </div>
  );
}
