"use client";

import { Plus } from "lucide-react";
import { EventIcon, ProgressRing } from "@/components/ui/primitives";
import { progressOf, projectListId } from "@/lib/tasks";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";

export function ProjectsOverview() {
  const projects = usePlanner((s) => s.projects);
  const tasks = usePlanner((s) => s.tasks);

  return (
    <div>
      <p className="mb-5 text-[13px] text-muted">
        Chaque projet se découpe en sous-tâches. Coche-les pour faire avancer la barre.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {projects.map((p) => {
          const progress = progressOf(tasks, p.id);
          const next = tasks
            .filter((t) => t.projectId === p.id && !t.done)
            .sort((a, b) => a.createdAt - b.createdAt)[0];
          const complete = progress.total > 0 && progress.done === progress.total;
          return (
            <button
              key={p.id}
              type="button"
              data-color={p.color}
              onClick={() => useUI.getState().setTaskList(projectListId(p.id))}
              className="group flex flex-col rounded-xl border border-line bg-surface p-4 text-left transition hover:border-[color-mix(in_oklab,var(--ev)_40%,var(--line))] hover:shadow-pop"
            >
              <div className="flex items-center gap-3">
                <span className="ev-soft ev-text flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <EventIcon icon={p.icon} className="size-4" />
                </span>
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{p.title}</span>
                <ProgressRing value={progress.ratio} size={22} />
              </div>
              <div className="mt-4 h-1 overflow-hidden rounded-full bg-subtle">
                <div className="ev-dot h-full rounded-full" style={{ width: `${progress.ratio * 100}%` }} />
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-3 text-[12px]">
                <span className="min-w-0 truncate text-muted">
                  {complete
                    ? "Terminé"
                    : next
                      ? `Ensuite : ${next.title}`
                      : "Aucune sous-tâche"}
                </span>
                <span className="shrink-0 font-mono text-faint tabular-nums">
                  {progress.done}/{progress.total}
                </span>
              </div>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => useUI.getState().setProjectEditor({ mode: "create" })}
          className="flex min-h-[124px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line text-[13px] font-medium text-faint transition hover:border-faint hover:text-muted"
        >
          <Plus className="size-5" />
          Nouveau projet
        </button>
      </div>
    </div>
  );
}
