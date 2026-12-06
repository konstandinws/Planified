import { findFreeSlot, formatClock, MINUTES_IN_DAY } from "@/lib/time";
import type { DateKey, Routine } from "@/lib/types";
import { uid, usePlanner } from "@/store/planner-store";
import { useUI, type DragItem, type RoutineEditorState } from "@/store/ui-store";

type Preset = NonNullable<Extract<RoutineEditorState, { mode: "create" }>["preset"]>;

const steps = (...titles: string[]) => titles.map((title) => ({ id: uid(), title }));

/** Starting points shown when there's no routine yet. */
export const ROUTINE_PRESETS: { label: string; hint: string; make: () => Preset }[] = [
  {
    label: "Musculation",
    hint: "3–5× par semaine",
    make: () => ({
      title: "Musculation",
      color: "emerald",
      icon: "dumbbell",
      frequency: { type: "weekly", min: 3, max: 5 },
      duration: 75,
      steps: steps("Échauffement", "Exercices principaux", "Accessoires", "Étirements"),
    }),
  },
  {
    label: "LeetCode",
    hint: "Tous les jours",
    make: () => ({
      title: "LeetCode",
      color: "violet",
      icon: "code",
      frequency: { type: "daily" },
      duration: 45,
      steps: steps("1 problème facile", "1 problème moyen", "Relire une solution optimale"),
    }),
  },
];

export const routineDragItem = (r: Routine): DragItem => ({
  title: r.title,
  color: r.color,
  icon: r.icon,
  duration: r.duration,
  routineId: r.id,
});

/** Next slot for a session: the routine's fixed time, else the next free slot. */
function sessionStart(r: Routine, ctx: { date: DateKey; today: DateKey; nowMinutes: number }) {
  return (
    r.time ??
    findFreeSlot(
      usePlanner.getState().events.filter((e) => e.date === ctx.date),
      r.duration,
      ctx.date === ctx.today ? ctx.nowMinutes : 8 * 60,
    )
  );
}

/** Opens the event editor pre-filled with a session of the routine, to pick its day and time. */
export function planRoutine(r: Routine, ctx: { date: DateKey; today: DateKey; nowMinutes: number }) {
  const start = sessionStart(r, ctx);
  const { duration, ...item } = routineDragItem(r);
  useUI.getState().setRoutinePopover(null);
  useUI.getState().openDraft({ ...item, date: ctx.date, start, end: Math.min(MINUTES_IN_DAY, start + duration) });
}

/** Places a session of the routine on `date`, at its fixed time or the next free slot. */
export function placeRoutine(r: Routine, ctx: { date: DateKey; today: DateKey; nowMinutes: number }) {
  const { addEvent, removeEvent } = usePlanner.getState();
  const start = sessionStart(r, ctx);
  const { duration, ...item } = routineDragItem(r);
  const ev = addEvent({ ...item, date: ctx.date, start, end: Math.min(MINUTES_IN_DAY, start + duration) });
  const ui = useUI.getState();
  ui.flash(ev.id);
  ui.showUndo(`${r.title} · ${formatClock(ev.start)} – ${formatClock(ev.end)}`, () => removeEvent(ev.id));
}

export function deleteRoutine(r: Routine) {
  const { removeRoutine, restoreRoutine } = usePlanner.getState();
  const snapshot = removeRoutine(r.id);
  if (snapshot) useUI.getState().showUndo(`Routine « ${r.title} » supprimée`, () => restoreRoutine(snapshot));
}
