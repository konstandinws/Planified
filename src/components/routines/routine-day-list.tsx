"use client";

import { useMemo } from "react";
import { CheckCircle, EventIcon } from "@/components/ui/primitives";
import { logOf, routineEntries, weekCount } from "@/lib/routines";
import { formatClock } from "@/lib/time";
import type { DateKey } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { routineAnchorProps, toggleRoutinePopover } from "./routine-popover";

/** Routines of one day as a checklist; hover or click a row to see its steps. */
export function RoutineDayList({ date, today, empty }: { date: DateKey; today: DateKey; empty?: string }) {
  const routines = usePlanner((s) => s.routines);
  const logs = usePlanner((s) => s.routineLogs);
  const events = usePlanner((s) => s.events);
  const entries = useMemo(
    () =>
      routineEntries(routines, logs, events, date, today).sort(
        (a, b) => (a.start ?? -1) - (b.start ?? -1),
      ),
    [routines, logs, events, date, today],
  );

  if (entries.length === 0) {
    return empty ? <p className="px-1 text-xs text-faint">{empty}</p> : null;
  }

  return (
    <ul className="space-y-0.5">
      {entries.map(({ routine: r, start, eventId }) => {
        const log = logOf(logs, r.id, date);
        const target = { routineId: r.id, date, eventId };
        const meta =
          start !== undefined
            ? formatClock(start)
            : r.steps.length
              ? `${log.checked.length}/${r.steps.length}`
              : r.frequency.type === "weekly"
                ? `${weekCount(r, logs, date)}/${r.frequency.min} sem.`
                : "";
        return (
          <li
            key={r.id}
            data-color={r.color}
            {...routineAnchorProps(target)}
            className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 transition hover:bg-subtle/70"
          >
            <CheckCircle
              checked={log.done}
              onToggle={() => usePlanner.getState().setRoutineDone(r.id, date, !log.done)}
              label={log.done ? "Marquer à faire" : "Marquer fait"}
              className={date > today ? "pointer-events-none opacity-40" : undefined}
            />
            <button
              type="button"
              onClick={(e) => toggleRoutinePopover(e.currentTarget.parentElement ?? e.currentTarget, target)}
              className="flex min-w-0 flex-1 items-center gap-2 text-left"
            >
              <EventIcon icon={r.icon} className="ev-text size-3.5 shrink-0" />
              <span className={log.done ? "truncate text-[13px] text-faint line-through" : "truncate text-[13px]"}>
                {r.title}
              </span>
              <span className="ml-auto shrink-0 font-mono text-[11px] text-faint tabular-nums">{meta}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
