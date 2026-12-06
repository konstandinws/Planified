import { getDay } from "date-fns";
import { fromDateKey, MINUTES_IN_DAY, shiftDateKey, weekDateKeys } from "./time";
import type { DateKey, Frequency, PlanEvent, Routine, RoutineLog } from "./types";

export const logKey = (routineId: string, date: DateKey) => `${routineId}|${date}`;

export const EMPTY_LOG: RoutineLog = { checked: [], done: false };

export const logOf = (logs: Record<string, RoutineLog>, routineId: string, date: DateKey) =>
  logs[logKey(routineId, date)] ?? EMPTY_LOG;

/** Monday-first, mapped to date-fns weekday numbers. */
export const WEEKDAYS = [
  { day: 1, short: "L", label: "Lun" },
  { day: 2, short: "M", label: "Mar" },
  { day: 3, short: "M", label: "Mer" },
  { day: 4, short: "J", label: "Jeu" },
  { day: 5, short: "V", label: "Ven" },
  { day: 6, short: "S", label: "Sam" },
  { day: 0, short: "D", label: "Dim" },
];

export function frequencyLabel(f: Frequency) {
  if (f.type === "daily") return "Tous les jours";
  if (f.type === "days") {
    if (f.days.length === 7) return "Tous les jours";
    return WEEKDAYS.filter((w) => f.days.includes(w.day))
      .map((w) => w.label)
      .join(" · ");
  }
  return f.min === f.max ? `${f.min}× par semaine` : `${f.min}–${f.max}× par semaine`;
}

/** Whether the routine is expected on that exact day (flexible weekly routines never are). */
export function isDueOn(r: Routine, date: DateKey) {
  if (date < r.start) return false;
  if (r.frequency.type === "daily") return true;
  if (r.frequency.type === "days") return r.frequency.days.includes(getDay(fromDateKey(date)));
  return false;
}

/** Sessions done in the (Monday-first) week containing `date`. */
export const weekCount = (r: Routine, logs: Record<string, RoutineLog>, date: DateKey) =>
  weekDateKeys(date).filter((d) => logOf(logs, r.id, d).done).length;

/**
 * Current streak: consecutive due days done (daily / fixed days),
 * or consecutive weeks reaching the minimum (weekly). Today / this week
 * only counts once done, so an unfinished today doesn't break it.
 */
export function streakOf(r: Routine, logs: Record<string, RoutineLog>, today: DateKey) {
  const f = r.frequency;
  if (f.type === "weekly") {
    let week = today;
    if (weekCount(r, logs, week) < f.min) week = shiftDateKey(week, -7);
    let n = 0;
    while (weekDateKeys(week)[6] >= r.start && weekCount(r, logs, week) >= f.min && n < 520) {
      n++;
      week = shiftDateKey(week, -7);
    }
    return { value: n, unit: n > 1 ? "semaines" : "semaine" };
  }
  let day = today;
  if (!logOf(logs, r.id, day).done) day = shiftDateKey(day, -1);
  let n = 0;
  for (let i = 0; i < 1000 && day >= r.start; i++, day = shiftDateKey(day, -1)) {
    if (!isDueOn(r, day)) continue;
    if (!logOf(logs, r.id, day).done) break;
    n++;
  }
  return { value: n, unit: n > 1 ? "jours" : "jour" };
}

/** A routine as it appears on a given day. */
export interface RoutineEntry {
  routine: Routine;
  date: DateKey;
  /** Set when it has a time slot: a session event, or the routine's fixed time. */
  start?: number;
  end?: number;
  /** Session event placed by the user on that day. */
  eventId?: string;
}

/**
 * Routines to show on a day:
 * - a session the user placed (real event), else
 * - the fixed-time occurrence of a daily / fixed-day routine, else
 * - an all-day reminder when due, or for flexible weekly routines: today while
 *   the weekly maximum isn't reached, and any day with progress logged.
 */
export function routineEntries(
  routines: Routine[],
  logs: Record<string, RoutineLog>,
  events: PlanEvent[],
  date: DateKey,
  today: DateKey,
): RoutineEntry[] {
  const out: RoutineEntry[] = [];
  for (const r of routines) {
    if (date < r.start) continue;
    const session = events.find((e) => e.routineId === r.id && e.date === date);
    if (session) {
      out.push({ routine: r, date, start: session.start, end: session.end, eventId: session.id });
      continue;
    }
    if (isDueOn(r, date)) {
      out.push(
        r.time !== undefined
          ? { routine: r, date, start: r.time, end: Math.min(MINUTES_IN_DAY, r.time + r.duration) }
          : { routine: r, date },
      );
      continue;
    }
    if (r.frequency.type === "weekly") {
      const log = logOf(logs, r.id, date);
      const touched = log.done || log.checked.length > 0;
      if (touched || (date === today && weekCount(r, logs, today) < r.frequency.max)) {
        out.push({ routine: r, date });
      }
    }
  }
  return out;
}

/** Calendar-shaped id of a routine's fixed-time occurrence (not stored). */
export const virtualId = (routineId: string, date: DateKey) => `routine:${routineId}:${date}`;
export const isVirtualId = (id: string) => id.startsWith("routine:");
