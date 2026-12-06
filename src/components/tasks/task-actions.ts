import { findFreeSlot, formatClock, MINUTES_IN_DAY } from "@/lib/time";
import type { DateKey, Task } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI, type DragItem } from "@/store/ui-store";

/** Default length of a scheduled task; resize the event on the grid to adjust. */
export const TASK_DURATION = 60;

/** How a task looks once on the calendar: its project's color and icon. */
export function taskDragItem(task: Task): DragItem {
  const project = usePlanner.getState().projects.find((p) => p.id === task.projectId);
  return {
    title: task.title,
    color: project?.color ?? "amber",
    icon: project?.icon ?? "check",
    duration: TASK_DURATION,
    taskId: task.id,
  };
}

const freeSlot = (date: DateKey, ctx: { today: DateKey; nowMinutes: number }) =>
  findFreeSlot(
    usePlanner.getState().events.filter((e) => e.date === date),
    TASK_DURATION,
    date === ctx.today ? ctx.nowMinutes : 8 * 60,
  );

/**
 * Opens the event editor pre-filled to schedule a task: on its due date (or today),
 * at the next free slot. The created event stays linked to the task.
 */
export function planTask(task: Task, ctx: { today: DateKey; nowMinutes: number }) {
  const date = task.due && task.due > ctx.today ? task.due : ctx.today;
  const start = freeSlot(date, ctx);
  const { duration, ...item } = taskDragItem(task);
  const ui = useUI.getState();
  ui.setTaskEditor(null);
  ui.openDraft({ ...item, date, start, end: Math.min(MINUTES_IN_DAY, start + duration) });
}

/** Puts a task straight on the calendar at the next free slot of `date`. */
export function placeTask(task: Task, ctx: { date: DateKey; today: DateKey; nowMinutes: number }) {
  const start = freeSlot(ctx.date, ctx);
  const { duration, ...item } = taskDragItem(task);
  const { addEvent, removeEvent } = usePlanner.getState();
  const ev = addEvent({ ...item, date: ctx.date, start, end: Math.min(MINUTES_IN_DAY, start + duration) });
  const ui = useUI.getState();
  ui.flash(ev.id);
  ui.showUndo(`${task.title} · ${formatClock(ev.start)} – ${formatClock(ev.end)}`, () => removeEvent(ev.id));
}

/** Deletes a task; "Annuler" restores it and re-links the events that scheduled it. */
export function deleteTask(task: Task) {
  const { removeTask, events } = usePlanner.getState();
  const linked = events.filter((e) => e.taskId === task.id).map((e) => e.id);
  removeTask(task.id);
  useUI.getState().showUndo(`« ${task.title} » supprimée`, () => {
    const { restoreTask, updateEvent } = usePlanner.getState();
    restoreTask(task);
    linked.forEach((id) => updateEvent(id, { taskId: task.id }));
  });
}

/** Toggles a task; completing it offers "Annuler". */
export function toggleTask(task: Task) {
  const { toggleTask, updateTask } = usePlanner.getState();
  toggleTask(task.id);
  if (!task.done) {
    useUI.getState().showUndo(`« ${task.title} » terminée`, () => updateTask(task.id, { done: false }));
  }
}
