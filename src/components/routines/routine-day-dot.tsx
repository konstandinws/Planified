"use client";

import clsx from "clsx";
import { Check } from "lucide-react";
import { isDueOn, logOf } from "@/lib/routines";
import { formatLongDate } from "@/lib/time";
import type { DateKey, Routine } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";

/**
 * One routine on one day: filled when done, ringed today, dashed when due and missed.
 * Clicking logs (or un-logs) a past day or today. Wrap it in a `group` to get hover states.
 */
export function RoutineDayDot({
  routine,
  date,
  today,
  className,
}: {
  routine: Routine;
  date: DateKey;
  today: DateKey;
  className?: string;
}) {
  const done = usePlanner((s) => logOf(s.routineLogs, routine.id, date).done);
  const due = isDueOn(routine, date);
  const locked = date > today || date < routine.start;
  return (
    <span
      className={clsx(
        "flex size-6 items-center justify-center rounded-full transition",
        done
          ? "ev-dot text-white"
          : date === today
            ? "ring-2 ring-[var(--ev)] ring-inset group-hover:bg-[color-mix(in_oklab,var(--ev)_15%,transparent)]"
            : due && !locked
              ? "border border-dashed border-faint group-hover:border-[var(--ev)]"
              : due
                ? "border border-line"
                : locked
                  ? "bg-subtle/60"
                  : "bg-subtle group-hover:bg-[color-mix(in_oklab,var(--ev)_15%,var(--subtle))]",
        className,
      )}
    >
      {done && <Check className="size-3" strokeWidth={3} />}
    </span>
  );
}

/** Accessible label + toggle for a day dot. */
export function dayDotProps(routine: Routine, date: DateKey, today: DateKey, done: boolean) {
  const locked = date > today || date < routine.start;
  return {
    disabled: locked,
    "aria-pressed": done,
    "aria-label": `${routine.title}, ${formatLongDate(date)} : ${done ? "fait" : "pas fait"}`,
    title: `${formatLongDate(date)}${done ? " · fait" : ""}`,
    onClick: () => usePlanner.getState().setRoutineDone(routine.id, date, !done),
  };
}
