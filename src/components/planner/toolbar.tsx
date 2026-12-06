"use client";

import { ChevronLeft, ChevronRight, Moon, PanelLeft, Sun } from "lucide-react";
import { useState } from "react";
import { IconButton, Segmented } from "@/components/ui/primitives";
import { formatLongDate, formatWeekRange, fromDateKey, shiftDateKey } from "@/lib/time";
import type { DateKey, ViewMode } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";

export function Toolbar({
  today,
  selectedDate,
  dates,
}: {
  today: DateKey;
  selectedDate: DateKey;
  dates: DateKey[];
}) {
  const view = usePlanner((s) => s.view);
  const setView = usePlanner((s) => s.setView);
  const step = view === "week" ? 7 : 1;
  const go = (d: DateKey) => useUI.getState().setSelectedDate(d);

  const isCurrent = view === "week" ? dates.includes(today) : selectedDate === today;
  const year = fromDateKey(selectedDate).getFullYear();

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-5">
      <IconButton
        label="Menu"
        onClick={() => useUI.getState().setSidebarOpen(true)}
        className="-ml-1 lg:hidden"
      >
        <PanelLeft className="size-4" />
      </IconButton>

      <div className="flex min-w-0 items-baseline gap-2">
        <h1 className="truncate text-[15px] font-semibold tracking-tight">
          {view === "week" ? formatWeekRange(dates) : formatLongDate(selectedDate)}
        </h1>
        {view === "day" && (
          <span className="hidden text-sm text-faint sm:inline">
            {selectedDate === today ? "Aujourd'hui" : year}
          </span>
        )}
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => go(today)}
          disabled={isCurrent}
          title="Aujourd'hui (T)"
          className="hidden h-8 rounded-lg border border-line px-3 text-[13px] font-medium transition hover:bg-subtle disabled:opacity-40 disabled:hover:bg-transparent sm:block"
        >
          Aujourd&apos;hui
        </button>
        <div className="flex">
          <IconButton label="Précédent (←)" onClick={() => go(shiftDateKey(selectedDate, -step))}>
            <ChevronLeft className="size-4" />
          </IconButton>
          <IconButton label="Suivant (→)" onClick={() => go(shiftDateKey(selectedDate, step))}>
            <ChevronRight className="size-4" />
          </IconButton>
        </div>
        <Segmented<ViewMode>
          value={view}
          onChange={setView}
          options={[
            { value: "day", label: "Jour", hint: "Vue jour (D)" },
            { value: "week", label: "Semaine", hint: "Vue semaine (W)" },
          ]}
        />
        <ThemeToggle />
      </div>
    </header>
  );
}

function ThemeToggle() {
  // Only rendered in the browser (the planner waits for hydration), so the DOM is readable here.
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  );
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("planified-theme", next);
    } catch {}
    setTheme(next);
  };
  return (
    <IconButton label={theme === "dark" ? "Thème clair" : "Thème sombre"} onClick={toggle} className="hidden sm:inline-flex">
      {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </IconButton>
  );
}
