"use client";

import { ChevronLeft, Plus } from "lucide-react";
import { PageHeader, useAddShortcut } from "@/components/tasks/tasks-page";
import { TaskList } from "@/components/tasks/task-list";
import { useClock } from "@/hooks/use-clock";
import { projectListId } from "@/lib/tasks";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { openProject, useProjectUrl } from "./project-nav";
import { ProjectsOverview } from "./projects-overview";

const backToAll = () => openProject(null);

/** All projects as cards, or one project's sub-tasks. */
export function ProjectsPage() {
  const { today, nowMinutes } = useClock();
  const openId = useUI((s) => s.openProjectId);
  // A deleted (or unknown) project falls back to the overview.
  const project = usePlanner((s) => (openId ? s.projects.find((p) => p.id === openId) : undefined));

  useProjectUrl();
  useAddShortcut(project ? backToAll : undefined);

  return (
    <>
      <PageHeader
        title={project?.title ?? "Projets"}
        before={
          project && (
            <>
              <button
                type="button"
                title="Tous les projets (Échap)"
                onClick={backToAll}
                className="-ml-1 inline-flex h-8 shrink-0 items-center gap-0.5 rounded-lg pr-2 pl-1 text-[13px] font-medium text-muted transition hover:bg-subtle hover:text-fg lg:-ml-2"
              >
                <ChevronLeft className="size-4" />
                Projets
              </button>
              <span aria-hidden className="text-faint">
                /
              </span>
            </>
          )
        }
        after={
          !project && (
            <button
              type="button"
              onClick={() => useUI.getState().setProjectEditor({ mode: "create" })}
              className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg bg-fg px-3 text-[13px] font-medium text-bg transition hover:opacity-90"
            >
              <Plus className="size-3.5" strokeWidth={2.5} />
              Projet
            </button>
          )
        }
      />
      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
          {project ? (
            <TaskList key={project.id} list={projectListId(project.id)} today={today} nowMinutes={nowMinutes} />
          ) : (
            <ProjectsOverview />
          )}
        </div>
      </div>
    </>
  );
}
