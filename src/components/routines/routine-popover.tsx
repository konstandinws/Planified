"use client";

import clsx from "clsx";
import { CalendarCog, Check, Flame, Pencil, X } from "lucide-react";
import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { EventIcon, IconButton } from "@/components/ui/primitives";
import { useClock } from "@/hooks/use-clock";
import { frequencyLabel, logOf, streakOf, weekCount } from "@/lib/routines";
import { formatClock, formatRelativeDay } from "@/lib/time";
import type { DateKey } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { RoutineChecklist } from "./routine-checklist";

const WIDTH = 288;
const MARGIN = 8;

interface Target {
  routineId: string;
  date: DateKey;
  eventId?: string;
}

let openTimer: ReturnType<typeof setTimeout> | undefined;
let closeTimer: ReturnType<typeof setTimeout> | undefined;

const sameTarget = (a: Target | null | undefined, b: Target) =>
  !!a && a.routineId === b.routineId && a.date === b.date;

/** Opens the checklist next to `el`: to its right, else its left, else above/below it. */
export function openRoutinePopover(el: HTMLElement, target: Target, pinned: boolean) {
  clearTimeout(openTimer);
  clearTimeout(closeTimer);
  const r = el.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const fitsRight = r.right + MARGIN + WIDTH <= vw - MARGIN;
  const fitsLeft = r.left - MARGIN - WIDTH >= MARGIN;
  const lowerHalf = r.top > vh * 0.55;

  let left: number;
  let top: number | undefined;
  let bottom: number | undefined;
  if (fitsRight || fitsLeft) {
    left = fitsRight ? r.right + MARGIN : r.left - MARGIN - WIDTH;
    if (lowerHalf) bottom = Math.max(MARGIN, vh - r.bottom);
    else top = Math.max(MARGIN, r.top);
  } else {
    left = Math.min(Math.max(MARGIN, r.left), vw - WIDTH - MARGIN);
    if (lowerHalf) bottom = vh - r.top + MARGIN;
    else top = r.bottom + MARGIN;
  }
  useUI.getState().setRoutinePopover({ ...target, left, top, bottom, pinned });
}

export function closeRoutinePopover() {
  clearTimeout(openTimer);
  clearTimeout(closeTimer);
  if (useUI.getState().routinePopover) useUI.getState().setRoutinePopover(null);
}

/** Click/tap: pin it open, or close it if it's already pinned on the same routine. */
export function toggleRoutinePopover(el: HTMLElement, target: Target) {
  const current = useUI.getState().routinePopover;
  if (current?.pinned && sameTarget(current, target)) closeRoutinePopover();
  else openRoutinePopover(el, target, true);
}

/** Mouse hover: open after a short delay, unless something is pinned. */
export function hoverRoutine(el: HTMLElement, target: Target) {
  clearTimeout(closeTimer);
  const current = useUI.getState().routinePopover;
  if (current?.pinned || sameTarget(current, target)) return;
  clearTimeout(openTimer);
  openTimer = setTimeout(() => openRoutinePopover(el, target, false), current ? 0 : 250);
}

export function leaveRoutine() {
  clearTimeout(openTimer);
  const current = useUI.getState().routinePopover;
  if (!current || current.pinned) return;
  closeTimer = setTimeout(() => {
    if (!useUI.getState().routinePopover?.pinned) useUI.getState().setRoutinePopover(null);
  }, 180);
}

/** Props for anything that shows a routine's popover on hover and on click. */
export function routineAnchorProps(target: Target) {
  return {
    "data-routine-anchor": "",
    onPointerEnter: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse") hoverRoutine(e.currentTarget, target);
    },
    onPointerLeave: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse") leaveRoutine();
    },
  };
}

export function RoutinePopover() {
  const pop = useUI((s) => s.routinePopover);
  const routine = usePlanner((s) => (pop ? s.routines.find((r) => r.id === pop.routineId) : undefined));
  const logs = usePlanner((s) => s.routineLogs);
  const event = usePlanner((s) => (pop?.eventId ? s.events.find((e) => e.id === pop.eventId) : undefined));
  const { today } = useClock();
  const ref = useRef<HTMLDivElement>(null);
  const open = Boolean(pop);

  useEffect(() => {
    if (!open) return;
    const inside = (t: EventTarget | null) => t instanceof Node && !!ref.current?.contains(t);
    const onDown = (e: PointerEvent) => {
      if (inside(e.target) || (e.target as HTMLElement | null)?.closest?.("[data-routine-anchor]")) return;
      closeRoutinePopover();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRoutinePopover();
    const onScroll = (e: Event) => !inside(e.target) && closeRoutinePopover();
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", closeRoutinePopover);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", closeRoutinePopover);
    };
  }, [open]);

  if (!pop || !routine) return null;

  const log = logOf(logs, routine.id, pop.date);
  const future = pop.date > today;
  const total = routine.steps.length;
  const checked = log.checked.length;
  const f = routine.frequency;
  const week = weekCount(routine, logs, pop.date);
  const streak = streakOf(routine, logs, today);
  const start = event?.start ?? routine.time;
  const end = event?.end ?? (routine.time !== undefined ? routine.time + routine.duration : undefined);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={routine.title}
      data-color={routine.color}
      onPointerEnter={() => clearTimeout(closeTimer)}
      onPointerLeave={(e) => e.pointerType === "mouse" && leaveRoutine()}
      className="animate-pop fixed z-50 flex max-h-[min(440px,80dvh)] flex-col rounded-xl border border-line bg-surface shadow-pop"
      style={{ left: pop.left, top: pop.top, bottom: pop.bottom, width: WIDTH }}
    >
      <div className="flex items-start gap-3 p-3.5 pb-2.5">
        <span className="ev-soft ev-text flex size-8 shrink-0 items-center justify-center rounded-lg">
          <EventIcon icon={routine.icon} className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-semibold">{routine.title}</div>
          <div className="truncate text-xs text-muted">
            {formatRelativeDay(pop.date, today)}
            {start !== undefined && end !== undefined
              ? ` · ${formatClock(start)} – ${formatClock(end)}`
              : ` · ${frequencyLabel(f)}`}
          </div>
        </div>
        {pop.pinned && (
          <IconButton label="Fermer" onClick={closeRoutinePopover} className="-mt-1 -mr-1.5 size-7">
            <X className="size-3.5" />
          </IconButton>
        )}
      </div>

      <div className="flex items-center gap-2.5 px-3.5 pb-2">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-subtle">
          <div
            className="ev-dot h-full rounded-full transition-[width] duration-300"
            style={{ width: `${(log.done ? 1 : total ? checked / total : 0) * 100}%` }}
          />
        </div>
        <span className="shrink-0 font-mono text-[11px] text-faint tabular-nums">
          {total ? `${checked}/${total}` : log.done ? "fait" : "à faire"}
        </span>
      </div>

      <RoutineChecklist routine={routine} date={pop.date} disabled={future} className="scroll-slim min-h-0 overflow-y-auto px-1.5 pb-2" />

      <div className="flex items-center gap-1 border-t border-line px-2 py-2">
        <button
          type="button"
          disabled={future}
          onClick={() => usePlanner.getState().setRoutineDone(routine.id, pop.date, !log.done)}
          className={clsx(
            "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium transition disabled:opacity-40",
            log.done ? "ev-soft ev-text" : "text-muted hover:bg-subtle hover:text-fg",
          )}
        >
          <Check className="size-3.5" strokeWidth={2.5} />
          {log.done ? "Fait" : "Marquer fait"}
        </button>
        <span
          className="ml-auto inline-flex items-center gap-1 px-1 text-[11.5px] text-muted tabular-nums"
          title={f.type === "weekly" ? "Séances cette semaine" : "Série en cours"}
        >
          {f.type === "weekly" ? (
            `${week}/${f.min} sem.`
          ) : (
            <>
              <Flame className={clsx("size-3.5", streak.value > 0 ? "text-orange-500" : "text-faint")} />
              {streak.value}
            </>
          )}
        </span>
        {event && (
          <IconButton
            label="Modifier la séance"
            onClick={() => {
              closeRoutinePopover();
              useUI.getState().openEvent(event.id);
            }}
            className="size-8"
          >
            <CalendarCog className="size-3.5" />
          </IconButton>
        )}
        <IconButton
          label="Modifier la routine"
          onClick={() => useUI.getState().setRoutineEditor({ mode: "edit", routine })}
          className="size-8"
        >
          <Pencil className="size-3.5" />
        </IconButton>
      </div>
    </div>
  );
}
