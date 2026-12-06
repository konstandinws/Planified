import { addDays, format, parse, startOfWeek } from "date-fns";
import { fr } from "date-fns/locale";
import type { DateKey, PlanEvent } from "./types";

export const MINUTES_IN_DAY = 24 * 60;
export const SNAP = 15;

export const toDateKey = (d: Date): DateKey => format(d, "yyyy-MM-dd");
export const fromDateKey = (k: DateKey): Date => parse(k, "yyyy-MM-dd", new Date(2000, 0, 1));

export const shiftDateKey = (k: DateKey, days: number): DateKey =>
  toDateKey(addDays(fromDateKey(k), days));

export const weekDateKeys = (k: DateKey): DateKey[] => {
  const monday = startOfWeek(fromDateKey(k), { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => toDateKey(addDays(monday, i)));
};

export const minutesOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes();

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export const snap = (minutes: number, step = SNAP) => Math.round(minutes / step) * step;

/** 870 -> "14:30" */
export const formatClock = (minutes: number) => {
  const m = clamp(Math.round(minutes), 0, MINUTES_IN_DAY);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
};

/** "14:30" -> 870, or null when invalid. */
export const parseClock = (value: string): number | null => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 24 || m > 59 || (h === 24 && m > 0)) return null;
  return h * 60 + m;
};

/** 90 -> "1h30", 45 -> "45 min", 120 -> "2h" */
export const formatDuration = (minutes: number) => {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const formatLongDate = (k: DateKey) =>
  capitalize(format(fromDateKey(k), "EEEE d MMMM", { locale: fr }));

export const formatMonthYear = (d: Date) => capitalize(format(d, "MMMM yyyy", { locale: fr }));

export const formatWeekRange = (keys: DateKey[]) => {
  const first = fromDateKey(keys[0]);
  const last = fromDateKey(keys[keys.length - 1]);
  const sameMonth = first.getMonth() === last.getMonth();
  return sameMonth
    ? `${format(first, "d")} – ${format(last, "d MMMM yyyy", { locale: fr })}`
    : `${format(first, "d MMM", { locale: fr })} – ${format(last, "d MMM yyyy", { locale: fr })}`;
};

export const formatRelativeDay = (k: DateKey, today: DateKey) => {
  if (k === today) return "Aujourd'hui";
  if (k === shiftDateKey(today, 1)) return "Demain";
  if (k === shiftDateKey(today, -1)) return "Hier";
  return formatLongDate(k);
};

/**
 * First free slot of `duration` minutes on a day, starting at `from`.
 * Falls back to `from` when the day is full.
 */
export const findFreeSlot = (
  events: Pick<PlanEvent, "start" | "end">[],
  duration: number,
  from: number,
): number => {
  const sorted = [...events].sort((a, b) => a.start - b.start);
  let candidate = Math.ceil(from / SNAP) * SNAP;
  while (candidate + duration <= MINUTES_IN_DAY) {
    const end = candidate + duration;
    const blocking = sorted.find((e) => e.start < end && e.end > candidate);
    if (!blocking) return candidate;
    candidate = Math.ceil(blocking.end / SNAP) * SNAP;
  }
  return clamp(Math.ceil(from / SNAP) * SNAP, 0, MINUTES_IN_DAY - duration);
};
