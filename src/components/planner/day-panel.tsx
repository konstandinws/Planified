"use client";

import clsx from "clsx";
import { Check } from "lucide-react";
import { useMemo } from "react";
import { RoutineDayList } from "@/components/routines/routine-day-list";
import { formatClock, formatDuration, formatRelativeDay } from "@/lib/time";
import type { DateKey } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";

export function DayPanel({ today, selectedDate }: { today: DateKey; selectedDate: DateKey }) {
  const allEvents = usePlanner((s) => s.events);
  const note = usePlanner((s) => s.dayNotes[selectedDate] ?? "");
  const setDayNote = usePlanner((s) => s.setDayNote);
  const toggleDone = usePlanner((s) => s.toggleDone);
  const tasks = usePlanner((s) => s.tasks);
  const projects = usePlanner((s) => s.projects);
  const taskById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const events = useMemo(
    () =>
      allEvents
        .filter((e) => e.date === selectedDate && !e.routineId)
        .sort((a, b) => a.start - b.start),
    [allEvents, selectedDate],
  );
  const done = events.filter((e) => e.done).length;
  const planned = events.reduce((sum, e) => sum + (e.end - e.start), 0);
  const progress = events.length ? done / events.length : 0;

  return (
    <div className="flex flex-col gap-6">
      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="text-[13px] font-semibold">Programme</h2>
          <span className="text-xs text-faint">{formatRelativeDay(selectedDate, today)}</span>
        </div>

        <div className="mt-3 flex items-end justify-between">
          <div>
            <span className="text-2xl font-semibold tracking-tight tabular-nums">{done}</span>
            <span className="text-sm text-faint tabular-nums">/{events.length} terminés</span>
          </div>
          <span className="text-xs text-muted tabular-nums">
            {planned ? `${formatDuration(planned)} planifiées` : "—"}
          </span>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-subtle">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500"
            style={{ width: `${progress * 100}%` }}
          />
        </div>

        {events.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-line px-3 py-4 text-center text-xs leading-relaxed text-faint">
            Rien de prévu pour l&apos;instant.
            <br />
            Tape une activité en haut ou glisse-en une.
          </p>
        ) : (
          <ul className="mt-3 space-y-0.5">
            {events.map((e) => {
              const task = e.taskId ? taskById.get(e.taskId) : undefined;
              const project = task?.projectId ? projectById.get(task.projectId) : undefined;
              const description = task ? e.notes || task.notes : undefined;
              return (
                <li key={e.id} data-color={e.color} className="group flex items-start gap-2.5 rounded-lg px-1.5 py-1 hover:bg-subtle">
                  <button
                    type="button"
                    aria-label={e.done ? "Marquer comme à faire" : "Marquer comme terminé"}
                    onClick={() => toggleDone(e.id)}
                    className={clsx(
                      "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[5px] border transition",
                      e.done ? "ev-dot border-transparent text-white" : "border-faint hover:border-[var(--ev)]",
                    )}
                  >
                    {e.done && <Check className="size-3" strokeWidth={3} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => useUI.getState().openEvent(e.id)}
                    className="flex min-w-0 flex-1 items-start gap-2 text-left"
                  >
                    <span className="mt-px w-10 shrink-0 font-mono text-[11px] leading-5 text-faint tabular-nums">
                      {formatClock(e.start)}
                    </span>
                    <span className="ev-dot mt-[7px] size-1.5 shrink-0 rounded-full" />
                    <span className="min-w-0 flex-1">
                      <span
                        className={clsx(
                          "block truncate text-[13px] leading-5",
                          e.done ? "text-faint line-through" : "text-fg",
                        )}
                      >
                        {e.title}
                      </span>
                      {task && (
                        <span className="block truncate text-[11.5px] text-faint">{project?.title ?? "À faire"}</span>
                      )}
                      {description && (
                        <span className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug whitespace-pre-line text-muted">
                          {description}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-[13px] font-semibold">Routines</h2>
        <RoutineDayList date={selectedDate} today={today} empty="Aucune routine ce jour-là." />
      </section>

      <section className="flex flex-col">
        <h2 className="mb-2 text-[13px] font-semibold">Notes du jour</h2>
        <textarea
          value={note}
          onChange={(e) => setDayNote(selectedDate, e.target.value)}
          placeholder="Priorités, idées, choses à ne pas oublier…"
          rows={8}
          className="input w-full resize-none bg-subtle/50 py-2.5 leading-relaxed"
        />
      </section>
    </div>
  );
}
