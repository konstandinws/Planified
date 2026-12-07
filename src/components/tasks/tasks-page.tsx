"use client";

import clsx from "clsx";
import { PanelLeft } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { IconButton } from "@/components/ui/primitives";
import { useClock } from "@/hooks/use-clock";
import { isForToday, listTitle } from "@/lib/tasks";
import type { TasksView } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { isModalOpen, useUI } from "@/store/ui-store";
import { TASK_ADD_ID } from "./add-task";
import { TaskList } from "./task-list";
import { openTaskList, useTaskListUrl } from "./task-nav";

/** "À faire" (tasks without a project) and "Aujourd'hui" (due today or late, all projects). */
export function TasksPage() {
  const { today, nowMinutes } = useClock();
  const projects = usePlanner((s) => s.projects);
  const list = useUI((s) => s.taskList);

  useTaskListUrl();
  useAddShortcut();

  return (
    <>
      <PageHeader title={listTitle(list, projects)} />
      <ListTabs current={list} today={today} />
      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
          <TaskList key={list} list={list} today={today} nowMinutes={nowMinutes} />
        </div>
      </div>
    </>
  );
}

/** Top bar of the Tasks and Projects pages: menu on small screens, then whatever is passed. */
export function PageHeader({ title, before, after }: { title: string; before?: ReactNode; after?: ReactNode }) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-5">
      <IconButton label="Menu" onClick={() => useUI.getState().setSidebarOpen(true)} className="-ml-1 lg:hidden">
        <PanelLeft className="size-4" />
      </IconButton>
      {before}
      <h1 className="truncate text-[15px] font-semibold tracking-tight">{title}</h1>
      {after}
    </header>
  );
}

/** List switcher for screens without the sidebar. */
function ListTabs({ current, today }: { current: TasksView; today: string }) {
  const todayCount = usePlanner((s) => s.tasks.filter((t) => isForToday(t, today)).length);
  const tabs: { id: TasksView; label: string }[] = [
    { id: "inbox", label: "À faire" },
    { id: "today", label: todayCount ? `Aujourd'hui · ${todayCount}` : "Aujourd'hui" },
  ];
  return (
    <div className="flex shrink-0 gap-1.5 border-b border-line px-3 py-2 lg:hidden">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => openTaskList(t.id)}
          className={clsx(
            "inline-flex h-7 shrink-0 items-center rounded-full px-3 text-[12.5px] font-medium transition",
            current === t.id ? "bg-fg text-bg" : "bg-subtle text-muted hover:text-fg",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** `/` or `n` focuses the "add a task" field. */
export function useAddShortcut(onEscape?: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isModalOpen()) return;
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key === "Escape" && onEscape) {
        onEscape();
        return;
      }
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
  }, [onEscape]);
}
