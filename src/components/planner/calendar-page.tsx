"use client";

import { useEffect, useMemo } from "react";
import { useClock } from "@/hooks/use-clock";
import { shiftDateKey, weekDateKeys } from "@/lib/time";
import { usePlanner } from "@/store/planner-store";
import { isModalOpen, useUI } from "@/store/ui-store";
import { DayPanel } from "./day-panel";
import { QUICK_ADD_ID, QuickAdd } from "./quick-add";
import { TimeGrid } from "./time-grid";
import { Toolbar } from "./toolbar";

export function CalendarPage() {
  const { today, nowMinutes } = useClock();
  const selectedDate = useUI((s) => s.selectedDate) ?? today;
  const view = usePlanner((s) => s.view);

  const dates = useMemo(
    () => (view === "week" ? weekDateKeys(selectedDate) : [selectedDate]),
    [view, selectedDate],
  );

  useCalendarShortcuts(today);

  return (
    <>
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
    </>
  );
}

function useCalendarShortcuts(today: string) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isModalOpen()) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;

      const ui = useUI.getState();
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
