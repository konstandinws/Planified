"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { EventEditor } from "@/components/planner/event-editor";
import { TaskPeek } from "@/components/planner/task-peek";
import { TemplateEditor } from "@/components/planner/template-editor";
import { RoutineEditor } from "@/components/routines/routine-editor";
import { RoutinePopover } from "@/components/routines/routine-popover";
import { ProjectEditor } from "@/components/projects/project-editor";
import { TaskEditor } from "@/components/tasks/task-editor";
import { useHydrated, useNow } from "@/hooks/use-clock";
import { isModalOpen, useUI } from "@/store/ui-store";
import { SECTIONS, sectionOf } from "./nav";
import { Sidebar } from "./sidebar";
import { Toaster } from "./toaster";

/**
 * Everything depends on the user's clock and localStorage, so the server only
 * prerenders a skeleton and the app renders once in the browser.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const now = useNow();
  if (!hydrated || !now) return <ShellSkeleton />;
  return <Shell>{children}</Shell>;
}

function Shell({ children }: { children: ReactNode }) {
  const sidebarOpen = useUI((s) => s.sidebarOpen);
  useSectionShortcuts();

  return (
    <div className="flex h-dvh overflow-hidden bg-bg text-fg">
      {/* Sidebar — desktop */}
      <aside className="hidden w-[272px] shrink-0 border-r border-line bg-bg lg:block">
        <Sidebar />
      </aside>

      {/* Sidebar — mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="animate-fade absolute inset-0 bg-black/30 backdrop-blur-[2px]"
            onClick={() => useUI.getState().setSidebarOpen(false)}
          />
          <aside className="animate-pop absolute inset-y-0 left-0 w-[300px] max-w-[85vw] border-r border-line bg-bg shadow-pop">
            <Sidebar inDrawer />
          </aside>
        </div>
      )}

      <main className="flex min-w-0 flex-1 flex-col bg-surface pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        {children}
      </main>

      <MobileTabs />
      <EventEditor />
      <TemplateEditor />
      <TaskEditor />
      <ProjectEditor />
      <RoutineEditor />
      <RoutinePopover />
      <TaskPeek />
      <Toaster />
    </div>
  );
}

/** Bottom tab bar on phones and small tablets. */
function MobileTabs() {
  const section = sectionOf(usePathname());
  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid h-14 max-w-lg grid-cols-5">
        {SECTIONS.map(({ id, href, label, icon: Icon }) => (
          <Link
            key={id}
            href={href}
            aria-current={section === id ? "page" : undefined}
            className={clsx(
              "flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition",
              section === id ? "text-accent" : "text-faint hover:text-fg",
            )}
          >
            <Icon className="size-5" strokeWidth={section === id ? 2.3 : 1.9} />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** "1" Accueil, "2" Calendrier, "3" Tâches, "4" Projets, "5" Routines. */
function useSectionShortcuts() {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isModalOpen()) return;
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable='true']")) return;
      const section = SECTIONS.find((s) => s.key === e.key);
      if (section) {
        e.preventDefault();
        router.push(section.href);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
}

function ShellSkeleton() {
  return (
    <div className="flex h-dvh bg-bg">
      <aside className="hidden w-[272px] shrink-0 border-r border-line lg:block" />
      <main className="flex flex-1 flex-col bg-surface">
        <div className="h-14 border-b border-line" />
      </main>
    </div>
  );
}
