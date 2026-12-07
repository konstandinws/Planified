import type { DateKey, PlanEvent } from "./types";

/**
 * Work time = calendar time spent on tasks, i.e. events linked to a task.
 * Each block is either done (accompli), over without being checked (manqué),
 * or still ahead / in progress (à venir).
 */
export type WorkStatus = "done" | "missed" | "upcoming";

export type WorkTotals = Record<WorkStatus, number>;

export const WORK_STATUSES: WorkStatus[] = ["done", "missed", "upcoming"];

export const emptyTotals = (): WorkTotals => ({ done: 0, missed: 0, upcoming: 0 });

export const totalOf = (t: WorkTotals) => t.done + t.missed + t.upcoming;

export function workStatus(e: PlanEvent, today: DateKey, nowMinutes: number): WorkStatus {
  if (e.done) return "done";
  if (e.date < today || (e.date === today && e.end <= nowMinutes)) return "missed";
  return "upcoming";
}

export interface WorkReport {
  /** One entry per requested day, in order. */
  days: (WorkTotals & { date: DateKey })[];
  /** Tasks with time in the period, most time first. */
  tasks: (WorkTotals & { taskId: string })[];
  total: WorkTotals;
  /** Days of the period up to today (for a daily average). */
  elapsedDays: number;
}

export function workReport(
  events: PlanEvent[],
  dates: DateKey[],
  today: DateKey,
  nowMinutes: number,
): WorkReport {
  const byDay = new Map(dates.map((d) => [d, emptyTotals()]));
  const byTask = new Map<string, WorkTotals>();
  const total = emptyTotals();

  for (const e of events) {
    const day = byDay.get(e.date);
    if (!e.taskId || !day) continue;
    const status = workStatus(e, today, nowMinutes);
    const minutes = e.end - e.start;
    day[status] += minutes;
    total[status] += minutes;
    const task = byTask.get(e.taskId) ?? emptyTotals();
    task[status] += minutes;
    byTask.set(e.taskId, task);
  }

  return {
    days: dates.map((date) => ({ date, ...byDay.get(date)! })),
    tasks: [...byTask]
      .map(([taskId, t]) => ({ taskId, ...t }))
      .sort((a, b) => totalOf(b) - totalOf(a) || b.done - a.done),
    total,
    elapsedDays: dates.filter((d) => d <= today).length,
  };
}
