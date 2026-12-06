"use client";

import clsx from "clsx";
import { Inbox, LayoutGrid, Plus, Sun, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { EventIcon, IconButton, ProgressRing, SidebarHeading } from "@/components/ui/primitives";
import { useClock } from "@/hooks/use-clock";
import { isForToday, progressOf, projectListId } from "@/lib/tasks";
import type { TaskListId } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";

/** Tasks section of the sidebar: smart lists, then projects. */
export function TasksSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { today } = useClock();
  const tasks = usePlanner((s) => s.tasks);
  const projects = usePlanner((s) => s.projects);
  const current = useUI((s) => s.taskList);

  const go = (list: TaskListId) => {
    useUI.getState().setTaskList(list);
    onNavigate?.();
  };

  const inboxCount = tasks.filter((t) => !t.done && !t.projectId).length;
  const todayTasks = tasks.filter((t) => isForToday(t, today));
  const hasLate = todayTasks.some((t) => (t.due ?? today) < today);

  return (
    <>
      <ul className="space-y-0.5">
        <ListItem icon={Inbox} active={current === "inbox"} onClick={() => go("inbox")} count={inboxCount}>
          À faire
        </ListItem>
        <ListItem
          icon={Sun}
          active={current === "today"}
          onClick={() => go("today")}
          count={todayTasks.length}
          alert={hasLate}
        >
          Aujourd&apos;hui
        </ListItem>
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
          <ListItem icon={LayoutGrid} active={current === "projects"} onClick={() => go("projects")}>
            Tous les projets
          </ListItem>
          {projects.map((p) => {
            const progress = progressOf(tasks, p.id);
            const active = current === projectListId(p.id);
            return (
              <li key={p.id} data-color={p.color}>
                <button
                  type="button"
                  onClick={() => go(projectListId(p.id))}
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

function ListItem({
  icon: Icon,
  active,
  onClick,
  count,
  alert,
  children,
}: {
  icon: LucideIcon;
  active: boolean;
  onClick: () => void;
  count?: number;
  alert?: boolean;
  children: ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={clsx(
          "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] transition",
          active ? "bg-subtle font-medium text-fg" : "text-muted hover:bg-subtle/70 hover:text-fg",
        )}
      >
        <Icon className={clsx("size-4 shrink-0", active && "text-accent")} strokeWidth={2} />
        <span className="flex-1 truncate">{children}</span>
        {!!count && (
          <span
            className={clsx(
              "font-mono text-[11px] tabular-nums",
              alert ? "rounded-full bg-now/12 px-1.5 text-now" : "text-faint",
            )}
          >
            {count}
          </span>
        )}
      </button>
    </li>
  );
}
