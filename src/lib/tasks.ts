import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { formatClock, formatRelativeDay, fromDateKey, shiftDateKey } from "./time";
import type { DateKey, PlanEvent, Project, Task, TaskListId } from "./types";

export const projectListId = (id: string): TaskListId => `project:${id}`;

export const projectIdOf = (list: TaskListId): string | null =>
  list.startsWith("project:") ? list.slice("project:".length) : null;

const byCreation = (a: Task, b: Task) => a.createdAt - b.createdAt;
const byCompletion = (a: Task, b: Task) => (b.completedAt ?? 0) - (a.completedAt ?? 0);

/** Open tasks due today or earlier. */
export const isForToday = (t: Task, today: DateKey) => !t.done && !!t.due && t.due <= today;

/** Tasks shown in a list, open ones in creation order, done ones most recent first. */
export function tasksOf(tasks: Task[], list: TaskListId, today: DateKey) {
  const projectId = projectIdOf(list);
  const inList = (t: Task) => {
    if (projectId) return t.projectId === projectId;
    if (list === "inbox") return !t.projectId;
    if (list === "today") return t.done ? t.due === today : isForToday(t, today);
    return false;
  };
  const all = tasks.filter(inList);
  return {
    open: all.filter((t) => !t.done).sort(byCreation),
    done: all.filter((t) => t.done).sort(byCompletion),
  };
}

export function progressOf(tasks: Task[], projectId: string) {
  const own = tasks.filter((t) => t.projectId === projectId);
  const done = own.filter((t) => t.done).length;
  return { done, total: own.length, ratio: own.length ? done / own.length : 0 };
}

export type DueTone = "late" | "today" | "soon" | "later";

export function dueLabel(due: DateKey, today: DateKey): { label: string; tone: DueTone } {
  const short = format(fromDateKey(due), "EEE d MMM", { locale: fr }).replace(/\./g, "");
  if (due < today) return { label: `En retard · ${short}`, tone: "late" };
  if (due === today) return { label: "Aujourd'hui", tone: "today" };
  if (due === shiftDateKey(today, 1)) return { label: "Demain", tone: "soon" };
  return { label: short, tone: "later" };
}

/** Next not-yet-done event scheduling this task, e.g. "Demain 14:00". */
export function scheduleLabel(events: PlanEvent[], taskId: string, today: DateKey): string | null {
  const next = events
    .filter((e) => e.taskId === taskId && !e.done && e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)[0];
  return next ? `${formatRelativeDay(next.date, today)} ${formatClock(next.start)}` : null;
}

/** "Aujourd'hui à 14:30", "Hier à 09:05", "3 déc. à 18:00". */
export function commentDate(timestamp: number, today: DateKey): string {
  const d = new Date(timestamp);
  const day = format(d, "yyyy-MM-dd");
  const time = format(d, "HH:mm");
  if (day === today) return `Aujourd'hui à ${time}`;
  if (day === shiftDateKey(today, -1)) return `Hier à ${time}`;
  return `${format(d, "d MMM", { locale: fr }).replace(/\./g, "")} à ${time}`;
}

export const listTitle = (list: TaskListId, projects: Project[]) => {
  if (list === "inbox") return "À faire";
  if (list === "today") return "Aujourd'hui";
  return projects.find((p) => p.id === projectIdOf(list))?.title ?? "Projet";
};
