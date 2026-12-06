"use client";

import clsx from "clsx";
import { CalendarPlus, Check, Flame, Pencil } from "lucide-react";
import { EventIcon, IconButton, ProgressRing } from "@/components/ui/primitives";
import { frequencyLabel, isDueOn, logOf, streakOf, WEEKDAYS, weekCount } from "@/lib/routines";
import { formatClock, formatDuration, formatLongDate, weekDateKeys } from "@/lib/time";
import type { DateKey, Routine } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { placeRoutine } from "./routine-actions";
import { RoutineChecklist } from "./routine-checklist";

export function RoutineCard({
  routine,
  today,
  nowMinutes,
}: {
  routine: Routine;
  today: DateKey;
  nowMinutes: number;
}) {
  const logs = usePlanner((s) => s.routineLogs);
  const log = logOf(logs, routine.id, today);
  const f = routine.frequency;
  const activeToday = isDueOn(routine, today) || (f.type === "weekly" && today >= routine.start);
  const streak = streakOf(routine, logs, today);
  const week = weekCount(routine, logs, today);

  return (
    <article
      data-color={routine.color}
      className="flex flex-col rounded-xl border border-line bg-surface transition hover:border-[color-mix(in_oklab,var(--ev)_35%,var(--line))]"
    >
      <header className="flex items-start gap-3 p-4 pb-3">
        <span className="ev-soft ev-text flex size-10 shrink-0 items-center justify-center rounded-xl">
          <EventIcon icon={routine.icon} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold tracking-tight">{routine.title}</h3>
          <p className="truncate text-xs text-muted">
            {frequencyLabel(f)}
            {routine.time !== undefined && ` · ${formatClock(routine.time)}`} · {formatDuration(routine.duration)}
          </p>
        </div>
        {f.type === "weekly" ? (
          <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted tabular-nums" title="Séances cette semaine">
            <ProgressRing value={week / f.min} size={18} />
            {week}/{f.min}
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-1 text-xs text-muted tabular-nums" title="Série en cours">
            <Flame className={clsx("size-4", streak.value > 0 ? "text-orange-500" : "text-faint")} />
            {streak.value} {streak.unit}
          </span>
        )}
        <IconButton
          label="Modifier la routine"
          onClick={() => useUI.getState().setRoutineEditor({ mode: "edit", routine })}
          className="-mt-1 -mr-1.5 size-7"
        >
          <Pencil className="size-3.5" />
        </IconButton>
      </header>

      <WeekStrip routine={routine} today={today} />

      <div className="mt-3 flex-1 border-t border-line px-2.5 pt-2.5 pb-2">
        <div className="mb-1 px-2 text-[11px] font-medium tracking-wide text-faint uppercase">
          {activeToday ? "Aujourd'hui" : "Étapes"}
        </div>
        <RoutineChecklist routine={routine} date={today} disabled={!activeToday} />
        {!activeToday && <p className="mt-1 px-2 text-xs text-faint">Pas prévue aujourd&apos;hui.</p>}
      </div>

      {activeToday && (
        <footer className="flex items-center gap-1 border-t border-line px-2.5 py-2">
          <button
            type="button"
            onClick={() => usePlanner.getState().setRoutineDone(routine.id, today, !log.done)}
            className={clsx(
              "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium transition",
              log.done ? "ev-soft ev-text" : "text-muted hover:bg-subtle hover:text-fg",
            )}
          >
            <Check className="size-3.5" strokeWidth={2.5} />
            {log.done ? "Fait aujourd'hui" : "Marquer fait"}
          </button>
          {routine.time === undefined && (
            <button
              type="button"
              onClick={() => placeRoutine(routine, { date: today, today, nowMinutes })}
              className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-muted transition hover:bg-subtle hover:text-fg"
            >
              <CalendarPlus className="size-3.5" />
              Planifier aujourd&apos;hui
            </button>
          )}
        </footer>
      )}
    </article>
  );
}

/** This week at a glance; tap a past day to log it. */
function WeekStrip({ routine, today }: { routine: Routine; today: DateKey }) {
  const logs = usePlanner((s) => s.routineLogs);
  const days = weekDateKeys(today);
  return (
    <div className="grid grid-cols-7 gap-1 px-4">
      {days.map((d, i) => {
        const done = logOf(logs, routine.id, d).done;
        const due = isDueOn(routine, d);
        const locked = d > today || d < routine.start;
        return (
          <button
            key={d}
            type="button"
            disabled={locked}
            onClick={() => usePlanner.getState().setRoutineDone(routine.id, d, !done)}
            title={`${formatLongDate(d)}${done ? " · fait" : ""}`}
            className="group flex flex-col items-center gap-1 disabled:cursor-default"
          >
            <span className={clsx("text-[10px] font-medium", d === today ? "text-fg" : "text-faint")}>
              {WEEKDAYS[i].short}
            </span>
            <span
              className={clsx(
                "flex size-6 items-center justify-center rounded-full transition",
                done
                  ? "ev-dot text-white"
                  : d === today
                    ? "ring-2 ring-[var(--ev)] ring-inset group-hover:bg-[color-mix(in_oklab,var(--ev)_15%,transparent)]"
                    : due && !locked
                      ? "border border-dashed border-faint group-hover:border-[var(--ev)]"
                      : due
                        ? "border border-line"
                        : locked
                          ? "bg-subtle/60"
                          : "bg-subtle group-hover:bg-[color-mix(in_oklab,var(--ev)_15%,var(--subtle))]",
              )}
            >
              {done && <Check className="size-3" strokeWidth={3} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
