"use client";

import { FolderKanban, Inbox, Sun } from "lucide-react";
import Link from "next/link";
import { PROJECTS_HREF } from "@/components/projects/project-nav";
import { SidebarItem } from "@/components/ui/primitives";
import { useClock } from "@/hooks/use-clock";
import { isForToday } from "@/lib/tasks";
import type { TasksView } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { openTaskList } from "./task-nav";

/** Tasks section of the sidebar: tasks without a project, and everything due today. */
export function TasksSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { today } = useClock();
  const tasks = usePlanner((s) => s.tasks);
  const current = useUI((s) => s.taskList);

  const go = (view: TasksView) => {
    openTaskList(view);
    onNavigate?.();
  };

  const inboxCount = tasks.filter((t) => !t.done && !t.projectId).length;
  const todayTasks = tasks.filter((t) => isForToday(t, today));
  const hasLate = todayTasks.some((t) => (t.due ?? today) < today);

  return (
    <>
      <ul className="space-y-0.5">
        <SidebarItem icon={Inbox} active={current === "inbox"} onClick={() => go("inbox")} count={inboxCount}>
          À faire
        </SidebarItem>
        <SidebarItem
          icon={Sun}
          active={current === "today"}
          onClick={() => go("today")}
          count={todayTasks.length}
          alert={hasLate}
        >
          Aujourd&apos;hui
        </SidebarItem>
      </ul>
      <Link
        href={PROJECTS_HREF}
        onClick={onNavigate}
        className="mt-6 flex items-start gap-2 rounded-lg px-2.5 py-2 text-[12px] leading-relaxed text-faint transition hover:bg-subtle/70 hover:text-muted"
      >
        <FolderKanban className="mt-0.5 size-3.5 shrink-0" />
        Les sous-tâches des projets sont dans Projets.
      </Link>
    </>
  );
}
