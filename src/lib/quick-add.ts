/**
 * Natural-language quick add, in French.
 *
 *   "Sport 18h"                  -> today 18:00–19:00 (Sport template)
 *   "LeetCode 20h"               -> a session of the LeetCode routine
 *   "Réviser maths demain 14h30 2h"
 *   "Réunion lundi 10h-11h30"
 *   "Lecture 30min"              -> next free slot, 30 min
 *   "Sieste 1h"                  -> a lone small hour (< 5h) is a duration; write "à 1h" for 01:00
 */
import { addMonths, getDate, getDay, setDate } from "date-fns";
import { clamp, findFreeSlot, fromDateKey, MINUTES_IN_DAY, shiftDateKey, toDateKey } from "./time";
import type { DateKey, EventDraft, PlanEvent, Routine, Template } from "./types";

export interface ParsedQuickAdd {
  title: string;
  date: DateKey;
  start: number | null;
  end: number | null;
  duration: number | null;
  template?: Template;
  /** Set when the title starts with a routine's name: the event becomes a session of it. */
  routine?: Routine;
}

const L = "(?<![\\p{L}\\d])"; // left word boundary, unicode-aware
const R = "(?![\\p{L}\\d])"; // right word boundary
const TIME_REQ = "\\d{1,2}\\s*(?:h\\s*(?:\\d{2})?|:\\d{2})";
const TIME_OPT = `\\d{1,2}(?:\\s*(?:h\\s*(?:\\d{2})?|:\\d{2}))?`;
const DUR = "\\d{1,2}\\s*h\\s*(?:\\d{2})?|\\d{1,3}\\s*(?:min|mn|m)";

const re = (src: string) => new RegExp(src, "iu");

const WEEKDAYS: Record<string, number> = {
  dimanche: 0,
  lundi: 1,
  mardi: 2,
  mercredi: 3,
  jeudi: 4,
  vendredi: 5,
  samedi: 6,
};

export const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

function parseTime(token: string): number | null {
  const m = /(\d{1,2})\s*(?:h|:)?\s*(\d{2})?/.exec(token);
  if (!m) return null;
  const h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (h > 24 || min > 59 || (h === 24 && min > 0)) return null;
  return h * 60 + min;
}

function parseDuration(token: string): number | null {
  const hours = /(\d{1,2})\s*h\s*(\d{2})?/i.exec(token);
  if (hours) return Number(hours[1]) * 60 + (hours[2] ? Number(hours[2]) : 0);
  const mins = /(\d{1,3})/.exec(token);
  return mins ? Number(mins[1]) : null;
}

type Take = (regex: RegExp) => RegExpExecArray | null;

/** Removes the first date expression ("demain", "lundi", "12/01", "le 15"…) and returns it. */
function takeDate(take: Take, today: DateKey): DateKey | null {
  if (take(re(`${L}apr[eè]s[\\s-]demain${R}`))) return shiftDateKey(today, 2);
  if (take(re(`${L}demain${R}`))) return shiftDateKey(today, 1);
  if (take(re(`${L}(?:aujourd'?hui|auj)${R}`))) return today;

  const wd = take(re(`${L}(${Object.keys(WEEKDAYS).join("|")})(\\s+prochain)?${R}`));
  if (wd) {
    const target = WEEKDAYS[normalize(wd[1])];
    let offset = (target - getDay(fromDateKey(today)) + 7) % 7;
    if (offset === 0 && wd[2]) offset = 7;
    return shiftDateKey(today, offset);
  }

  const base = fromDateKey(today);
  const dm = take(re(`${L}(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?${R}`));
  if (dm) {
    const year = dm[3] ? Number(dm[3].length === 2 ? `20${dm[3]}` : dm[3]) : base.getFullYear();
    const d = new Date(year, Number(dm[2]) - 1, Number(dm[1]));
    if (Number.isNaN(d.getTime())) return null;
    // "01/01" typed in December means next January.
    if (!dm[3] && toDateKey(d) < today) d.setFullYear(year + 1);
    return toDateKey(d);
  }

  const le = take(re(`${L}le\\s+(\\d{1,2})${R}(?!\\s*(?:h|:|min|mn))`));
  if (le) {
    const day = Number(le[1]);
    if (day < 1 || day > 31) return null;
    return toDateKey(day >= getDate(base) ? setDate(base, day) : setDate(addMonths(base, 1), day));
  }
  return null;
}

/** "Rendre le devoir demain" -> { title: "Rendre le devoir", due: <tomorrow> } */
export function parseTaskInput(input: string, today: DateKey): { title: string; due?: DateKey } {
  let rest = ` ${input} `;
  const take: Take = (regex) => {
    const m = regex.exec(rest);
    if (m) rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`;
    return m;
  };
  const due = takeDate(take, today) ?? undefined;
  const title = rest.replace(/\s+/g, " ").trim().replace(/(?:\s+(?:pour|de|le|à|a))+$/iu, "").trim();
  return { title: due ? title : input.trim(), due };
}

export function parseQuickAdd(
  input: string,
  ctx: { today: DateKey; templates: Template[]; routines?: Routine[] },
): ParsedQuickAdd {
  let rest = ` ${input} `;
  const take = (regex: RegExp): RegExpExecArray | null => {
    const m = regex.exec(rest);
    if (m) rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`;
    return m;
  };

  const date = takeDate(take, ctx.today) ?? ctx.today;

  // --- Times ----------------------------------------------------------------
  let start: number | null = null;
  let end: number | null = null;
  let duration: number | null = null;

  const range = take(
    re(`${L}(?:de\\s+)?(${TIME_OPT})\\s*(?:-|–|->|\\s(?:à|a|jusqu'?à)\\s)\\s*(${TIME_REQ})${R}`),
  );
  if (range) {
    start = parseTime(range[1]);
    end = parseTime(range[2]);
  }

  const keywordDur = take(re(`${L}(?:pendant|durée|duree)\\s+(${DUR})${R}`));
  if (keywordDur) duration = parseDuration(keywordDur[1]);

  if (duration === null) {
    const minutes = take(re(`${L}(\\d{1,3})\\s*(?:min|mn|m)${R}`));
    if (minutes) duration = Number(minutes[1]);
  }

  // Remaining time tokens: first one is a start time, then a duration or an end time.
  const tokenRe = re(`${L}(?:(à|a|@|vers)\\s*)?(${TIME_REQ})${R}`);
  for (let m = take(tokenRe); m; m = take(tokenRe)) {
    const value = parseTime(m[2]);
    if (value === null) continue;
    const explicit = Boolean(m[1]) || m[2].includes(":");
    const hour = Math.floor(value / 60);
    if (start === null && (explicit || hour >= 5 || duration !== null)) {
      start = value;
    } else if (start !== null && end === null && duration === null && value > start && (explicit || hour >= 5)) {
      end = value;
    } else if (duration === null) {
      duration = parseDuration(m[2]);
    } else if (start === null) {
      start = value;
    }
  }

  // --- Title & template ------------------------------------------------------
  const title = rest
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:(?:à|a|de|le|pour|pendant|vers|@)\s+)+/iu, "")
    .replace(/(?:\s+(?:à|a|de|le|pour|pendant|vers|@))+$/iu, "")
    .trim();

  // The longest name the title starts with wins; a routine beats an activity on a tie.
  const nTitle = normalize(title);
  const bestMatch = <T extends { title: string }>(items: T[]) =>
    items
      .filter((t) => {
        const n = normalize(t.title);
        return n && (nTitle === n || nTitle.startsWith(`${n} `));
      })
      .sort((a, b) => b.title.length - a.title.length)[0];
  const template = bestMatch(ctx.templates);
  const routine = bestMatch(ctx.routines ?? []);
  if (routine && (!template || routine.title.length >= template.title.length)) {
    return { title, date, start, end, duration, routine };
  }
  return { title, date, start, end, duration, template };
}

/** Turn a parsed sentence into a concrete event, filling gaps with the next free slot. */
export function resolveQuickAdd(
  parsed: ParsedQuickAdd,
  ctx: { events: PlanEvent[]; today: DateKey; nowMinutes: number },
): EventDraft | null {
  if (!parsed.title) return null;
  const dayEvents = ctx.events.filter((e) => e.date === parsed.date);

  let duration =
    parsed.start !== null && parsed.end !== null && parsed.end > parsed.start
      ? parsed.end - parsed.start
      : (parsed.duration ?? parsed.routine?.duration ?? parsed.template?.duration ?? 60);
  duration = clamp(duration, 5, MINUTES_IN_DAY);

  const from = parsed.date === ctx.today ? ctx.nowMinutes : 8 * 60;
  const start = parsed.start ?? parsed.routine?.time ?? findFreeSlot(dayEvents, duration, from);
  const end = clamp(start + duration, start + 5, MINUTES_IN_DAY);

  return {
    title: parsed.title,
    date: parsed.date,
    start: Math.min(start, MINUTES_IN_DAY - 5),
    end,
    color: parsed.routine?.color ?? parsed.template?.color ?? "indigo",
    icon: parsed.routine?.icon ?? parsed.template?.icon,
    templateId: parsed.template?.id,
    routineId: parsed.routine?.id,
  };
}
