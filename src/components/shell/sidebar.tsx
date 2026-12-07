"use client";

import clsx from "clsx";
import { CalendarCheck2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { CalendarSidebar } from "@/components/planner/calendar-sidebar";
import { ProjectsSidebar } from "@/components/projects/projects-sidebar";
import { RoutinesSidebar } from "@/components/routines/routines-sidebar";
import { TasksSidebar } from "@/components/tasks/tasks-sidebar";
import { Kbd } from "@/components/ui/primitives";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { SECTIONS, sectionOf } from "./nav";

/** App sidebar: brand, section switcher, then the current section's own content. */
export function Sidebar({ inDrawer = false }: { inDrawer?: boolean }) {
  const section = sectionOf(usePathname());
  // Project sub-tasks are counted in Projets, not here.
  const openTasks = usePlanner((s) => s.tasks.filter((t) => !t.done && !t.projectId).length);
  const close = inDrawer ? () => useUI.getState().setSidebarOpen(false) : undefined;

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2.5 px-5">
        <span className="flex size-7 items-center justify-center rounded-lg bg-fg text-bg">
          <CalendarCheck2 className="size-4" strokeWidth={2.2} />
        </span>
        <span className="text-[15px] font-semibold tracking-tight">Planified</span>
      </div>

      <nav className="space-y-0.5 px-3 pb-3" aria-label="Sections">
        {SECTIONS.map(({ id, href, label, icon: Icon, key }) => {
          const active = section === id;
          return (
            <Link
              key={id}
              href={href}
              onClick={close}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "group flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] font-medium transition",
                active ? "bg-subtle text-fg" : "text-muted hover:bg-subtle/70 hover:text-fg",
              )}
            >
              <Icon className={clsx("size-4", active && "text-accent")} strokeWidth={2.1} />
              {label}
              {id === "tasks" && openTasks > 0 && (
                <span className="ml-auto font-mono text-[11px] text-faint tabular-nums group-hover:hidden">
                  {openTasks}
                </span>
              )}
              <Kbd className="ml-auto hidden group-hover:inline-flex">{key}</Kbd>
            </Link>
          );
        })}
      </nav>

      <div className="mx-5 border-t border-line" />

      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-6">
        {section === "dashboard" && <DashboardSidebar onNavigate={close} />}
        {section === "calendar" && <CalendarSidebar onNavigate={close} withDayPanel={inDrawer} />}
        {section === "tasks" && <TasksSidebar onNavigate={close} />}
        {section === "projects" && <ProjectsSidebar onNavigate={close} />}
        {section === "routines" && <RoutinesSidebar />}
      </div>
    </div>
  );
}
