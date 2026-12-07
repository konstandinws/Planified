"use client";

import clsx from "clsx";
import { LayoutGrid, Plus } from "lucide-react";
import { EventIcon, IconButton, ProgressRing, SidebarHeading, SidebarItem } from "@/components/ui/primitives";
import { progressOf } from "@/lib/tasks";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { openProject } from "./project-nav";

/** Projects section of the sidebar: the overview, then each project with its progress. */
export function ProjectsSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const tasks = usePlanner((s) => s.tasks);
  const projects = usePlanner((s) => s.projects);
  const current = useUI((s) => s.openProjectId);
  const shown = current && projects.some((p) => p.id === current) ? current : null;

  const go = (id: string | null) => {
    openProject(id);
    onNavigate?.();
  };

  return (
    <>
      <ul className="space-y-0.5">
        <SidebarItem icon={LayoutGrid} active={shown === null} onClick={() => go(null)} count={projects.length}>
          Tous les projets
        </SidebarItem>
      </ul>

      <section className="mt-6">
        <SidebarHeading
          action={
            <IconButton
              label="Nouveau projet"
              onClick={() => useUI.getState().setProjectEditor({ mode: "create" })}
              className="size-6"
            >
              <Plus className="size-3.5" />
            </IconButton>
          }
        >
          Projets
        </SidebarHeading>
        <ul className="space-y-0.5">
          {projects.map((p) => {
            const progress = progressOf(tasks, p.id);
            const active = shown === p.id;
            return (
              <li key={p.id} data-color={p.color}>
                <button
                  type="button"
                  onClick={() => go(p.id)}
                  className={clsx(
                    "flex h-9 w-full items-center gap-2.5 rounded-lg px-1.5 text-left text-[13px] transition",
                    active ? "bg-subtle font-medium text-fg" : "text-muted hover:bg-subtle/70 hover:text-fg",
                  )}
                >
                  <span className="ev-soft ev-text flex size-6 shrink-0 items-center justify-center rounded-md">
                    <EventIcon icon={p.icon} className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{p.title}</span>
                  {progress.total > 0 && (
                    <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-faint tabular-nums">
                      {progress.done}/{progress.total}
                      <ProgressRing value={progress.ratio} size={14} />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {projects.length === 0 && (
          <button
            type="button"
            onClick={() => useUI.getState().setProjectEditor({ mode: "create" })}
            className="mt-2 w-full rounded-lg border border-dashed border-line px-3 py-3 text-left text-[12px] leading-relaxed text-faint transition hover:border-faint hover:text-muted"
          >
            Crée un projet pour le découper en sous-tâches.
          </button>
        )}
      </section>
    </>
  );
}
