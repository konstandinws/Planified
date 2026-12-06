"use client";

import clsx from "clsx";
import { PanelLeft, Plus } from "lucide-react";
import { useEffect } from "react";
import { IconButton } from "@/components/ui/primitives";
import { useClock } from "@/hooks/use-clock";
import { isForToday, listTitle, projectIdOf, projectListId } from "@/lib/tasks";
import type { TaskListId } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { isModalOpen, useUI } from "@/store/ui-store";
import { TASK_ADD_ID } from "./add-task";
import { ProjectsOverview } from "./projects-overview";
import { TaskList } from "./task-list";

export function TasksPage() {
  const { today, nowMinutes } = useClock();
  const projects = usePlanner((s) => s.projects);
  const selected = useUI((s) => s.taskList);

  // A deleted project falls back to the overview.
  const projectId = projectIdOf(selected);
  const list: TaskListId =
    projectId && !projects.some((p) => p.id === projectId) ? "projects" : selected;

  useTaskShortcuts();

  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-5">
        <IconButton
          label="Menu"
          onClick={() => useUI.getState().setSidebarOpen(true)}
          className="-ml-1 lg:hidden"
        >
          <PanelLeft className="size-4" />
        </IconButton>
        <h1 className="truncate text-[15px] font-semibold tracking-tight">{listTitle(list, projects)}</h1>
        {list === "projects" && (
          <button
            type="button"
            onClick={() => useUI.getState().setProjectEditor({ mode: "create" })}
            className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg bg-fg px-3 text-[13px] font-medium text-bg transition hover:opacity-90"
          >
            <Plus className="size-3.5" strokeWidth={2.5} />
            Projet
          </button>
        )}
      </header>

      <ListTabs current={list} today={today} />

      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
          {list === "projects" ? (
            <ProjectsOverview />
          ) : (
            <TaskList key={list} list={list} today={today} nowMinutes={nowMinutes} />
          )}
        </div>
      </div>
    </>
  );
}

/** Horizontal list switcher for screens without the sidebar. */
function ListTabs({ current, today }: { current: TaskListId; today: string }) {
  const projects = usePlanner((s) => s.projects);
  const todayCount = usePlanner((s) => s.tasks.filter((t) => isForToday(t, today)).length);
  const tabs: { id: TaskListId; label: string; color?: string }[] = [
    { id: "inbox", label: "À faire" },
    { id: "today", label: todayCount ? `Aujourd'hui · ${todayCount}` : "Aujourd'hui" },
    { id: "projects", label: "Projets" },
    ...projects.map((p) => ({ id: projectListId(p.id), label: p.title, color: p.color })),
  ];
  return (
    <div className="scroll-slim flex shrink-0 gap-1.5 overflow-x-auto border-b border-line px-3 py-2 lg:hidden">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          data-color={t.color}
          onClick={() => useUI.getState().setTaskList(t.id)}
          className={clsx(
            "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium transition",
            current === t.id ? "bg-fg text-bg" : "bg-subtle text-muted hover:text-fg",
          )}
        >
          {t.color && <span className="ev-dot size-1.5 rounded-full" />}
          {t.label}
        </button>
      ))}
    </div>
  );
}

function useTaskShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isModalOpen()) return;
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key === "/" || e.key.toLowerCase() === "n") {
        const input = document.getElementById(TASK_ADD_ID);
        if (input) {
          e.preventDefault();
          input.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
