"use client";

import { useEffect, useMemo } from "react";
import { useHydrated, useNow } from "@/hooks/use-clock";
import { minutesOfDay, shiftDateKey, toDateKey, weekDateKeys } from "@/lib/time";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { DayPanel } from "./day-panel";
import { EventEditor } from "./event-editor";
import { QUICK_ADD_ID, QuickAdd } from "./quick-add";
import { Sidebar } from "./sidebar";
import { TemplateEditor } from "./template-editor";
import { TimeGrid } from "./time-grid";
import { Toaster } from "./toaster";
import { Toolbar } from "./toolbar";

/**
 * Everything here depends on the user's clock and localStorage, so the server only
 * prerenders a skeleton and the planner renders once in the browser.
 */
export function Planner() {
  const hydrated = useHydrated();
  const now = useNow();
  if (!hydrated || !now) return <PlannerSkeleton />;
  return <PlannerApp now={now} />;
}

function PlannerApp({ now }: { now: number }) {
  const nowDate = new Date(now);
  const today = toDateKey(nowDate);
  const nowMinutes = minutesOfDay(nowDate);

  const selectedDate = useUI((s) => s.selectedDate) ?? today;
  const sidebarOpen = useUI((s) => s.sidebarOpen);
  const view = usePlanner((s) => s.view);

  const dates = useMemo(
    () => (view === "week" ? weekDateKeys(selectedDate) : [selectedDate]),
    [view, selectedDate],
  );

  useKeyboardShortcuts(today);

  return (
    <div className="flex h-dvh overflow-hidden bg-bg text-fg">
      {/* Sidebar — desktop */}
      <aside className="hidden w-[272px] shrink-0 border-r border-line bg-bg lg:block">
        <Sidebar
          today={today}
          selectedDate={selectedDate}
          nowMinutes={nowMinutes}
          withDayPanel={false}
        />
      </aside>

      {/* Sidebar — mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="animate-fade absolute inset-0 bg-black/30 backdrop-blur-[2px]"
            onClick={() => useUI.getState().setSidebarOpen(false)}
          />
          <aside className="animate-pop absolute inset-y-0 left-0 w-[300px] max-w-[85vw] border-r border-line bg-bg shadow-pop">
            <Sidebar
              today={today}
              selectedDate={selectedDate}
              nowMinutes={nowMinutes}
              onNavigate={() => useUI.getState().setSidebarOpen(false)}
              withDayPanel
            />
          </aside>
        </div>
      )}

      <main className="flex min-w-0 flex-1 flex-col bg-surface">
        <Toolbar today={today} selectedDate={selectedDate} dates={dates} />
        <QuickAdd today={today} nowMinutes={nowMinutes} />
        <div className="flex min-h-0 flex-1 border-t border-line">
          <div className="flex min-w-0 flex-1 flex-col pr-1 sm:pr-3">
            <TimeGrid
              key={view}
              dates={dates}
              today={today}
              nowMinutes={nowMinutes}
              selectedDate={selectedDate}
            />
          </div>
          <aside className="scroll-slim hidden w-[300px] shrink-0 overflow-y-auto border-l border-line bg-bg p-5 xl:block">
            <DayPanel today={today} selectedDate={selectedDate} />
          </aside>
        </div>
      </main>

      <EventEditor />
      <TemplateEditor />
      <Toaster />
    </div>
  );
}

function useKeyboardShortcuts(today: string) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      const ui = useUI.getState();
      if (ui.editor || ui.templateEditor) return;

      const planner = usePlanner.getState();
      const current = ui.selectedDate ?? today;
      const step = planner.view === "week" ? 7 : 1;

      switch (e.key.toLowerCase()) {
        case "/":
        case "n":
          e.preventDefault();
          document.getElementById(QUICK_ADD_ID)?.focus();
          break;
        case "arrowleft":
          ui.setSelectedDate(shiftDateKey(current, -step));
          break;
        case "arrowright":
          ui.setSelectedDate(shiftDateKey(current, step));
          break;
        case "t":
          ui.setSelectedDate(today);
          break;
        case "d":
          planner.setView("day");
          break;
        case "w":
        case "s":
          planner.setView("week");
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [today]);
}

function PlannerSkeleton() {
  return (
    <div className="flex h-dvh bg-bg">
      <aside className="hidden w-[272px] shrink-0 border-r border-line lg:block" />
      <main className="flex flex-1 flex-col bg-surface">
        <div className="h-14 border-b border-line" />
        <div className="px-5 py-3">
          <div className="h-11 rounded-xl border border-line" />
        </div>
      </main>
    </div>
  );
}
