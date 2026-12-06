"use client";

import clsx from "clsx";
import { CheckCircle } from "@/components/ui/primitives";
import { logOf } from "@/lib/routines";
import type { DateKey, Routine } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";

/** A routine's steps for one day, each one checkable. */
export function RoutineChecklist({
  routine,
  date,
  disabled,
  className,
}: {
  routine: Routine;
  date: DateKey;
  disabled?: boolean;
  className?: string;
}) {
  const log = usePlanner((s) => logOf(s.routineLogs, routine.id, date));
  const toggle = (stepId: string) => usePlanner.getState().toggleRoutineStep(routine.id, date, stepId);

  if (routine.steps.length === 0) {
    return (
      <p className={clsx("px-2 text-xs leading-relaxed text-faint", className)}>
        Pas d&apos;étapes : coche simplement la routine une fois faite.
      </p>
    );
  }

  return (
    <ul className={clsx("space-y-px", className)}>
      {routine.steps.map((step) => {
        const checked = log.checked.includes(step.id);
        return (
          <li key={step.id} className="flex items-center gap-2.5 rounded-md px-2 py-1 transition hover:bg-subtle/70">
            <CheckCircle
              checked={checked}
              onToggle={() => !disabled && toggle(step.id)}
              label={step.title}
              className={clsx("size-4", disabled && "pointer-events-none opacity-50")}
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() => toggle(step.id)}
              className={clsx(
                "min-w-0 flex-1 truncate text-left text-[13px] disabled:cursor-default",
                checked ? "text-faint line-through" : "text-fg",
              )}
            >
              {step.title}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
