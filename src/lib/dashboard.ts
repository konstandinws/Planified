import { logOf, routineEntries, virtualId } from "./routines";
import type { ColorKey, DateKey, IconKey, PlanEvent, Routine, RoutineLog, Task } from "./types";

interface Data {
  events: PlanEvent[];
  routines: Routine[];
  routineLogs: Record<string, RoutineLog>;
}

/** Something with a time slot on a day: an event, or a routine (session or fixed time). */
export interface AgendaItem {
  kind: "event" | "routine";
  /** Event id, or the routine occurrence's virtual id. */
  id: string;
  title: string;
  start: number;
  end: number;
  color: ColorKey;
  icon?: IconKey;
  done: boolean;
  routineId?: string;
  /** Stored event behind the item (absent for a routine's automatic occurrence). */
  eventId?: string;
}

export function dayAgenda(d: Data, date: DateKey, today: DateKey): AgendaItem[] {
  const items: AgendaItem[] = d.events
    .filter((e) => e.date === date && !e.routineId)
    .map((e) => ({
      kind: "event",
      id: e.id,
      title: e.title,
      start: e.start,
      end: e.end,
      color: e.color,
      icon: e.icon,
      done: e.done,
      eventId: e.id,
    }));
  for (const entry of routineEntries(d.routines, d.routineLogs, d.events, date, today)) {
    if (entry.start === undefined || entry.end === undefined) continue;
    const r = entry.routine;
    items.push({
      kind: "routine",
      id: entry.eventId ?? virtualId(r.id, date),
      title: r.title,
      start: entry.start,
      end: entry.end,
      color: r.color,
      icon: r.icon,
      done: logOf(d.routineLogs, r.id, date).done,
      routineId: r.id,
      eventId: entry.eventId,
    });
  }
  return items.sort((a, b) => a.start - b.start || a.end - b.end);
}

/**
 * A few open tasks, most pressing first: late and due today, then by due date,
 * then the undated ones in the order they were added.
 */
export function nextTasks(tasks: Task[]) {
  return tasks
    .filter((t) => !t.done)
    .sort((a, b) => {
      if (a.due && b.due) return a.due.localeCompare(b.due) || a.createdAt - b.createdAt;
      if (a.due || b.due) return a.due ? -1 : 1;
      return a.createdAt - b.createdAt;
    });
}

export function greeting(nowMinutes: number) {
  if (nowMinutes < 5 * 60) return "Bonne nuit";
  if (nowMinutes < 12 * 60) return "Bonjour";
  if (nowMinutes < 18 * 60) return "Bon après-midi";
  return "Bonsoir";
}
