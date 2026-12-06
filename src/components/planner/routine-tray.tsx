"use client";

import { Check, Plus } from "lucide-react";
import { placeRoutine, routineDragItem } from "@/components/routines/routine-actions";
import { EventIcon } from "@/components/ui/primitives";
import { frequencyLabel, isDueOn, logOf, weekCount } from "@/lib/routines";
import { formatClock, formatDuration } from "@/lib/time";
import type { DateKey, Routine } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";

/**
 * Routines, ready to go on the calendar: drag one onto the grid,
 * or click it to add a session in the next free slot of the selected day.
 */
export function RoutineTray({
  selectedDate,
  today,
  nowMinutes,
}: {
  selectedDate: DateKey;
  today: DateKey;
  nowMinutes: number;
}) {
  const routines = usePlanner((s) => s.routines);
  const logs = usePlanner((s) => s.routineLogs);
  const newRoutine = () => useUI.getState().setRoutineEditor({ mode: "create" });

  if (routines.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-[12px] leading-relaxed text-faint">
        Aucune routine pour l&apos;instant.
        <button
          type="button"
          onClick={newRoutine}
          className="mx-auto mt-1.5 flex items-center gap-1 font-medium text-accent hover:underline"
        >
          <Plus className="size-3" /> Créer une routine
        </button>
      </div>
    );
  }

  const status = (r: Routine) => {
    if (logOf(logs, r.id, selectedDate).done) {
      return (
        <span className="inline-flex items-center gap-0.5 text-accent">
          <Check className="size-3" strokeWidth={2.5} /> fait
        </span>
      );
    }
    if (r.frequency.type === "weekly") return `${weekCount(r, logs, selectedDate)}/${r.frequency.min} cette sem.`;
    if (r.time !== undefined && isDueOn(r, selectedDate)) return `auto · ${formatClock(r.time)}`;
    return frequencyLabel(r.frequency);
  };

  return (
    <div>
      <ul className="space-y-0.5">
        {routines.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              data-color={r.color}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "copy";
                e.dataTransfer.setData("text/plain", r.title);
                useUI.getState().setDragItem(routineDragItem(r));
              }}
              onDragEnd={() => useUI.getState().setDragItem(null)}
              onClick={() => placeRoutine(r, { date: selectedDate, today, nowMinutes })}
              title="Ajouter une séance au prochain créneau libre (ou glisser sur le calendrier)"
              className="flex w-full cursor-grab items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left transition hover:bg-subtle active:cursor-grabbing"
            >
              <span className="ev-soft ev-text flex size-7 shrink-0 items-center justify-center rounded-md">
                <EventIcon icon={r.icon} className="size-3.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">{r.title}</span>
                <span className="block truncate text-[11px] text-faint">{status(r)}</span>
              </span>
              <span className="shrink-0 font-mono text-[11px] text-faint tabular-nums">
                {formatDuration(r.duration)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={newRoutine}
        className="mt-1 flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-[12.5px] text-muted transition hover:bg-subtle hover:text-fg"
      >
        <Plus className="size-3.5" /> Nouvelle routine
      </button>
      <p className="mt-2 px-1 text-[11.5px] leading-relaxed text-faint">
        Glisse une routine sur le calendrier, ou clique pour ajouter une séance au prochain créneau
        libre. Celles à heure fixe s&apos;affichent toutes seules.
      </p>
    </div>
  );
}
