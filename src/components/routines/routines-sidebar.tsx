"use client";

import { Plus } from "lucide-react";
import { EventIcon, IconButton, SidebarHeading } from "@/components/ui/primitives";
import { useClock } from "@/hooks/use-clock";
import { frequencyLabel } from "@/lib/routines";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { RoutineDayList } from "./routine-day-list";

/** Routines section of the sidebar: today's routines, then all of them. */
export function RoutinesSidebar() {
  const { today } = useClock();
  const routines = usePlanner((s) => s.routines);

  return (
    <>
      <SidebarHeading>Aujourd&apos;hui</SidebarHeading>
      <RoutineDayList date={today} today={today} empty="Rien de prévu aujourd'hui." />

      <section className="mt-6">
        <SidebarHeading
          action={
            <IconButton
              label="Nouvelle routine"
              onClick={() => useUI.getState().setRoutineEditor({ mode: "create" })}
              className="size-6"
            >
              <Plus className="size-3.5" />
            </IconButton>
          }
        >
          Routines
        </SidebarHeading>
        <ul className="space-y-0.5">
          {routines.map((r) => (
            <li key={r.id} data-color={r.color}>
              <button
                type="button"
                onClick={() => useUI.getState().setRoutineEditor({ mode: "edit", routine: r })}
                className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left transition hover:bg-subtle/70"
              >
                <span className="ev-soft ev-text flex size-7 shrink-0 items-center justify-center rounded-md">
                  <EventIcon icon={r.icon} className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{r.title}</span>
                  <span className="block truncate text-[11px] text-faint">{frequencyLabel(r.frequency)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
