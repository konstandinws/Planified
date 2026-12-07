"use client";

import clsx from "clsx";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Check, Repeat } from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  closeRoutinePopover,
  routineAnchorProps,
  toggleRoutinePopover,
} from "@/components/routines/routine-popover";
import { routineDragItem } from "@/components/routines/routine-actions";
import { taskPeekProps } from "./task-peek";
import { CheckCircle, EventIcon } from "@/components/ui/primitives";
import { layoutDay } from "@/lib/layout";
import { isVirtualId, logOf, routineEntries, virtualId, type RoutineEntry } from "@/lib/routines";
import { clamp, formatClock, fromDateKey, MINUTES_IN_DAY, snap, SNAP } from "@/lib/time";
import type { ColorKey, DateKey, PlanEvent, Project, Routine, Task } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";

const HOUR_PX = 56;
const PX_PER_MIN = HOUR_PX / 60;
const HOURS = Array.from({ length: 24 }, (_, h) => h);

type Interaction =
  | { type: "create"; date: DateKey; anchor: number; current: number }
  | {
      type: "move";
      id: string;
      date: DateKey;
      start: number;
      end: number;
      grab: number;
      x: number;
      y: number;
      moved: boolean;
    }
  | { type: "resize"; id: string; date: DateKey; start: number; end: number };

type Of<K extends Interaction["type"]> = Extract<Interaction, { type: K }>;

interface TimeGridProps {
  dates: DateKey[];
  today: DateKey;
  nowMinutes: number;
  selectedDate: DateKey;
}

export function TimeGrid({ dates, today, nowMinutes, selectedDate }: TimeGridProps) {
  const events = usePlanner((s) => s.events);
  const routines = usePlanner((s) => s.routines);
  const routineLogs = usePlanner((s) => s.routineLogs);
  const tasks = usePlanner((s) => s.tasks);
  const projects = usePlanner((s) => s.projects);
  const updateEvent = usePlanner((s) => s.updateEvent);
  const addEvent = usePlanner((s) => s.addEvent);
  const setView = usePlanner((s) => s.setView);
  const editor = useUI((s) => s.editor);
  const dragItem = useUI((s) => s.dragItem);
  const flashId = useUI((s) => s.flashId);

  const scrollRef = useRef<HTMLDivElement>(null);
  const columns = useRef(new Map<DateKey, HTMLDivElement>());
  const [interaction, setInteraction] = useState<Interaction | null>(null);
  const [dropAt, setDropAt] = useState<{ date: DateKey; start: number } | null>(null);
  const isWeek = dates.length > 1;

  // Start scrolled around "now" (or the morning).
  const [initialScroll] = useState(() =>
    Math.max(0, (dates.includes(today) ? nowMinutes - 120 : 7 * 60) * PX_PER_MIN),
  );
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: initialScroll });
  }, [initialScroll]);

  // Bring freshly created events into view.
  useEffect(() => {
    if (!flashId) return;
    document
      .querySelector(`[data-event-id="${flashId}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [flashId]);

  const minuteAt = (col: HTMLElement, clientY: number) =>
    (clientY - col.getBoundingClientRect().top) / PX_PER_MIN;

  const columnAt = (clientX: number): [DateKey, HTMLDivElement] | null => {
    for (const [date, el] of columns.current) {
      const r = el.getBoundingClientRect();
      if (clientX >= r.left && clientX < r.right) return [date, el];
    }
    return null;
  };

  /** Follows the pointer on window until release. */
  function track<T extends Interaction>(
    initial: T,
    onMove: (prev: T, e: PointerEvent) => T,
    onEnd: (final: T) => void,
  ) {
    let current = initial;
    setInteraction(current);
    const move = (e: PointerEvent) => {
      current = onMove(current, e);
      setInteraction(current);
    };
    const cleanup = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      setInteraction(null);
    };
    const up = () => {
      cleanup();
      onEnd(current);
    };
    const cancel = () => cleanup();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
  }

  const openDraftAt = (date: DateKey, start: number, end: number) =>
    useUI.getState().openDraft({ title: "", date, start, end, color: "indigo" });

  /** Click on an event: routines show their checklist, other events open the editor. */
  const openEvent = (event: PlanEvent, anchor: HTMLElement) => {
    if (event.routineId) {
      toggleRoutinePopover(anchor, {
        routineId: event.routineId,
        date: event.date,
        eventId: isVirtualId(event.id) ? undefined : event.id,
      });
    } else {
      useUI.getState().openEvent(event.id);
    }
  };

  /** Applies a new slot; a routine's automatic occurrence becomes a session for that day. */
  const commitSlot = (event: PlanEvent, slot: { date: DateKey; start: number; end: number }) => {
    if (!isVirtualId(event.id)) {
      updateEvent(event.id, slot);
      return;
    }
    const ev = addEvent({
      title: event.title,
      color: event.color,
      icon: event.icon,
      routineId: event.routineId,
      ...slot,
    });
    useUI.getState().flash(ev.id);
  };

  const startCreate = (date: DateKey, e: ReactPointerEvent) => {
    const col = columns.current.get(date);
    if (!col) return;
    closeRoutinePopover();
    const anchor = Math.floor(clamp(minuteAt(col, e.clientY), 0, MINUTES_IN_DAY - 1) / SNAP) * SNAP;
    track<Of<"create">>(
      { type: "create", date, anchor, current: anchor },
      (prev, ev) => ({ ...prev, current: clamp(snap(minuteAt(col, ev.clientY)), 0, MINUTES_IN_DAY) }),
      ({ anchor, current }) => {
        let start = Math.min(anchor, current);
        let end = Math.max(anchor, current);
        if (end - start < SNAP) {
          start = anchor;
          end = Math.min(MINUTES_IN_DAY, anchor + 60);
        }
        openDraftAt(date, start, end);
      },
    );
  };

  const startMove = (event: PlanEvent, e: ReactPointerEvent<HTMLElement>) => {
    const col = columns.current.get(event.date);
    if (!col) return;
    const anchor = e.currentTarget;
    const virtual = isVirtualId(event.id);
    const duration = event.end - event.start;
    closeRoutinePopover();
    track<Of<"move">>(
      {
        type: "move",
        id: event.id,
        date: event.date,
        start: event.start,
        end: event.end,
        grab: minuteAt(col, e.clientY) - event.start,
        x: e.clientX,
        y: e.clientY,
        moved: false,
      },
      (prev, ev) => {
        const moved = prev.moved || Math.hypot(ev.clientX - prev.x, ev.clientY - prev.y) > 4;
        if (!moved) return prev;
        // An automatic routine occurrence only moves within its own day.
        const hit = virtual ? null : columnAt(ev.clientX);
        const [date, el] = hit ?? [prev.date, columns.current.get(prev.date) ?? col];
        const start = clamp(snap(minuteAt(el, ev.clientY) - prev.grab), 0, MINUTES_IN_DAY - duration);
        return { ...prev, moved, date, start, end: start + duration };
      },
      (final) => {
        if (!final.moved) openEvent(event, anchor);
        else commitSlot(event, { date: final.date, start: final.start, end: final.end });
      },
    );
  };

  const startResize = (event: PlanEvent) => {
    const col = columns.current.get(event.date);
    if (!col) return;
    closeRoutinePopover();
    track<Of<"resize">>(
      { type: "resize", id: event.id, date: event.date, start: event.start, end: event.end },
      (prev, ev) => ({
        ...prev,
        end: clamp(snap(minuteAt(col, ev.clientY)), prev.start + SNAP, MINUTES_IN_DAY),
      }),
      (final) => commitSlot(event, { date: event.date, start: event.start, end: final.end }),
    );
  };

  const dropItem = (date: DateKey, start: number) => {
    const item = useUI.getState().dragItem;
    if (!item) return;
    const { duration, ...rest } = item;
    const ev = addEvent({ ...rest, date, start, end: Math.min(MINUTES_IN_DAY, start + duration) });
    useUI.getState().setDragItem(null);
    useUI.getState().flash(ev.id);
  };

  // Routines of each visible day: timed ones go on the grid, the others in the top row.
  const routinesByDate = useMemo(
    () => new Map(dates.map((d) => [d, routineEntries(routines, routineLogs, events, d, today)])),
    [dates, routines, routineLogs, events, today],
  );
  const routineById = useMemo(() => new Map(routines.map((r) => [r.id, r])), [routines]);
  const taskById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  // Events as displayed: stored events + automatic routine occurrences,
  // with a dragged event following the pointer.
  const byDate = useMemo(() => {
    const map = new Map<DateKey, PlanEvent[]>(dates.map((d) => [d, []]));
    const all: PlanEvent[] = events.map((e) =>
      e.routineId ? { ...e, done: logOf(routineLogs, e.routineId, e.date).done } : e,
    );
    for (const [d, entries] of routinesByDate) {
      for (const { routine: r, start, end, eventId } of entries) {
        if (eventId || start === undefined || end === undefined) continue;
        all.push({
          id: virtualId(r.id, d),
          title: r.title,
          date: d,
          start,
          end,
          color: r.color,
          icon: r.icon,
          done: logOf(routineLogs, r.id, d).done,
          routineId: r.id,
        });
      }
    }
    for (const e of all) {
      const live =
        interaction && interaction.type !== "create" && interaction.id === e.id
          ? { ...e, date: interaction.date, start: interaction.start, end: interaction.end }
          : e;
      map.get(live.date)?.push(live);
    }
    return map;
  }, [events, dates, interaction, routinesByDate, routineLogs]);

  const allDay = dates.map((d) => (routinesByDate.get(d) ?? []).filter((e) => e.start === undefined));
  const hasAllDay = allDay.some((list) => list.length > 0);
  const activeId = interaction && interaction.type !== "create" ? interaction.id : null;

  return (
    <div
      ref={scrollRef}
      className="scroll-slim relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
      style={{ ["--hour" as string]: `${HOUR_PX}px` }}
    >
      {(isWeek || hasAllDay) && (
        <div className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
          {isWeek && (
            <div className="flex">
              <div className="w-14 shrink-0" />
              {dates.map((d) => {
                const date = fromDateKey(d);
                const isToday = d === today;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      useUI.getState().setSelectedDate(d);
                      setView("day");
                    }}
                    className={clsx(
                      "group flex flex-1 flex-col items-center gap-0.5 border-l border-line py-2 transition first:border-l-0 hover:bg-subtle",
                      d === selectedDate && !isToday && "bg-subtle/60",
                    )}
                  >
                    <span className="text-[11px] font-medium tracking-wide text-faint uppercase">
                      {format(date, "EEE", { locale: fr }).replace(".", "")}
                    </span>
                    <span
                      className={clsx(
                        "flex size-7 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
                        isToday ? "bg-accent text-accent-fg" : "text-fg",
                      )}
                    >
                      {format(date, "d")}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {hasAllDay && (
            <div className={clsx("flex", isWeek && "border-t border-line")}>
              <div className="flex w-14 shrink-0 items-start justify-end pt-2 pr-2 text-faint" title="Routines du jour">
                <Repeat className="size-3.5" />
              </div>
              {dates.map((d, i) => (
                <div key={d} className="flex min-w-0 flex-1 flex-wrap gap-1 border-l border-line p-1">
                  {allDay[i].map((entry) => (
                    <RoutineChip key={entry.routine.id} entry={entry} today={today} />
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="relative flex" style={{ height: 24 * HOUR_PX }}>
        {/* Hour gutter */}
        <div className="relative w-14 shrink-0 select-none">
          {HOURS.slice(1).map((h) => (
            <span
              key={h}
              className="absolute right-2 -translate-y-1/2 font-mono text-[10.5px] text-faint tabular-nums"
              style={{ top: h * HOUR_PX }}
            >
              {String(h).padStart(2, "0")}:00
            </span>
          ))}
          {dates.includes(today) && (
            <span
              className="absolute right-1 z-10 -translate-y-1/2 rounded-md bg-now px-1 py-px font-mono text-[10px] font-semibold text-white tabular-nums"
              style={{ top: nowMinutes * PX_PER_MIN }}
            >
              {formatClock(nowMinutes)}
            </span>
          )}
        </div>

        {/* Day columns */}
        {dates.map((d) => {
          const dayEvents = byDate.get(d) ?? [];
          const ghosts: { start: number; end: number; color: ColorKey; title: string }[] = [];
          if (interaction?.type === "create" && interaction.date === d) {
            const start = Math.min(interaction.anchor, interaction.current);
            const end = Math.max(interaction.anchor, interaction.current, start + SNAP);
            ghosts.push({ start, end, color: "indigo", title: "" });
          }
          if (editor?.mode === "create" && editor.draft.date === d) {
            ghosts.push({ ...editor.draft, title: editor.draft.title || "Nouvel événement" });
          }
          if (dragItem && dropAt?.date === d) {
            ghosts.push({
              start: dropAt.start,
              end: dropAt.start + dragItem.duration,
              color: dragItem.color,
              title: dragItem.title,
            });
          }

          return (
            <DayColumn
              key={d}
              date={d}
              isToday={d === today}
              nowMinutes={nowMinutes}
              registerRef={(el) => {
                if (el) columns.current.set(d, el);
                else columns.current.delete(d);
              }}
              onBackgroundPointerDown={(e) => startCreate(d, e)}
              onBackgroundTap={(clientY) => {
                const col = columns.current.get(d);
                if (!col) return;
                const start = Math.floor(clamp(minuteAt(col, clientY), 0, MINUTES_IN_DAY - 1) / SNAP) * SNAP;
                openDraftAt(d, start, Math.min(MINUTES_IN_DAY, start + 60));
              }}
              onDragOverAt={(clientY) => {
                const t = useUI.getState().dragItem;
                const col = columns.current.get(d);
                if (!t || !col) return false;
                const start = clamp(
                  Math.floor(minuteAt(col, clientY) / SNAP) * SNAP,
                  0,
                  MINUTES_IN_DAY - t.duration,
                );
                setDropAt((prev) => (prev?.date === d && prev.start === start ? prev : { date: d, start }));
                return true;
              }}
              onDragLeave={() => setDropAt((prev) => (prev?.date === d ? null : prev))}
              onDrop={() => {
                if (dropAt?.date === d) dropItem(d, dropAt.start);
                setDropAt(null);
              }}
            >
              {layoutDay(dayEvents).map(({ item, lane, lanes }) => {
                const routine = item.routineId ? routineById.get(item.routineId) : undefined;
                const task = item.taskId ? taskById.get(item.taskId) : undefined;
                return (
                  <EventCard
                    key={item.id}
                    event={item}
                    routine={routine}
                    task={task}
                    project={task?.projectId ? projectById.get(task.projectId) : undefined}
                    checked={routine ? logOf(routineLogs, routine.id, item.date).checked : undefined}
                    lane={lane}
                    lanes={lanes}
                    active={activeId === item.id}
                    flashing={flashId === item.id}
                    onPointerDown={(e) => startMove(item, e)}
                    onResizeDown={() => startResize(item)}
                    onOpen={(el) => openEvent(item, el)}
                    onToggleDone={() => {
                      if (item.routineId) {
                        usePlanner.getState().setRoutineDone(item.routineId, item.date, !item.done);
                      } else {
                        usePlanner.getState().toggleDone(item.id);
                      }
                    }}
                  />
                );
              })}
              {ghosts.map((g, i) => (
                <Ghost key={i} {...g} />
              ))}
            </DayColumn>
          );
        })}
      </div>
    </div>
  );
}

/** A routine without a time slot, pinned at the top of its day. Drag it onto the grid to schedule it. */
function RoutineChip({ entry, today }: { entry: RoutineEntry; today: DateKey }) {
  const { routine: r, date } = entry;
  const log = usePlanner((s) => logOf(s.routineLogs, r.id, date));
  const target = { routineId: r.id, date };
  return (
    <div
      data-color={r.color}
      {...routineAnchorProps(target)}
      draggable
      onDragStart={(e) => {
        closeRoutinePopover();
        e.dataTransfer.effectAllowed = "copy";
        e.dataTransfer.setData("text/plain", r.title);
        useUI.getState().setDragItem(routineDragItem(r));
      }}
      onDragEnd={() => useUI.getState().setDragItem(null)}
      className={clsx(
        "ev-soft flex h-7 max-w-full min-w-0 cursor-grab items-center gap-1.5 rounded-md pr-2 pl-1 text-[12px] active:cursor-grabbing",
        log.done && "opacity-60",
      )}
    >
      <CheckCircle
        checked={log.done}
        onToggle={() => usePlanner.getState().setRoutineDone(r.id, date, !log.done)}
        label={log.done ? "Marquer à faire" : "Marquer fait"}
        className={clsx("size-4", date > today && "pointer-events-none opacity-40")}
      />
      <button
        type="button"
        onClick={(e) => toggleRoutinePopover(e.currentTarget.parentElement ?? e.currentTarget, target)}
        className="ev-text flex min-w-0 items-center gap-1 font-medium"
      >
        <EventIcon icon={r.icon} className="size-3 shrink-0" />
        <span className={clsx("truncate", log.done && "line-through")}>{r.title}</span>
        {r.steps.length > 0 && !log.done && (
          <span className="shrink-0 font-mono text-[10.5px] opacity-70 tabular-nums">
            {log.checked.length}/{r.steps.length}
          </span>
        )}
      </button>
    </div>
  );
}

function DayColumn({
  date,
  isToday,
  nowMinutes,
  registerRef,
  onBackgroundPointerDown,
  onBackgroundTap,
  onDragOverAt,
  onDragLeave,
  onDrop,
  children,
}: {
  date: DateKey;
  isToday: boolean;
  nowMinutes: number;
  registerRef: (el: HTMLDivElement | null) => void;
  onBackgroundPointerDown: (e: ReactPointerEvent) => void;
  onBackgroundTap: (clientY: number) => void;
  onDragOverAt: (clientY: number) => boolean;
  onDragLeave: () => void;
  onDrop: () => void;
  children: ReactNode;
}) {
  const touch = useRef<{ x: number; y: number } | null>(null);

  return (
    <div
      ref={registerRef}
      data-date={date}
      className="hour-grid relative flex-1 border-l border-line"
      onPointerDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.pointerType === "touch") {
          touch.current = { x: e.clientX, y: e.clientY };
          return;
        }
        if (e.button !== 0) return;
        e.preventDefault();
        onBackgroundPointerDown(e);
      }}
      onPointerUp={(e) => {
        const start = touch.current;
        touch.current = null;
        if (e.pointerType !== "touch" || !start) return;
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) onBackgroundTap(e.clientY);
      }}
      onPointerCancel={() => (touch.current = null)}
      onDragOver={(e) => {
        if (onDragOverAt(e.clientY)) {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onDragLeave();
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
    >
      {children}
      {isToday && (
        <div
          className="pointer-events-none absolute inset-x-0 z-20 h-px bg-now"
          style={{ top: nowMinutes * PX_PER_MIN }}
        >
          <span className="absolute -top-1 -left-1 size-2 rounded-full bg-now" />
        </div>
      )}
    </div>
  );
}

function EventCard({
  event,
  routine,
  task,
  project,
  checked,
  lane,
  lanes,
  active,
  flashing,
  onPointerDown,
  onResizeDown,
  onOpen,
  onToggleDone,
}: {
  event: PlanEvent;
  routine?: Routine;
  /** Task this event schedules: the card then reads project, task, description. */
  task?: Task;
  project?: Project;
  checked?: string[];
  lane: number;
  lanes: number;
  active: boolean;
  flashing: boolean;
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
  onResizeDown: () => void;
  onOpen: (el: HTMLElement) => void;
  onToggleDone: () => void;
}) {
  const lastPointer = useRef<string>("mouse");
  const duration = event.end - event.start;
  const compact = duration < 45;
  const height = Math.max(duration * PX_PER_MIN - 2, 14);
  const virtual = isVirtualId(event.id);
  const anchor = routine
    ? routineAnchorProps({ routineId: routine.id, date: event.date, eventId: virtual ? undefined : event.id })
    : {};
  // Room left for steps under the title and time, at ~16px per line.
  const stepRows = routine && !compact ? Math.max(0, Math.floor((height - 38) / 16)) : 0;
  const stepsDone = checked?.length ?? 0;
  // Task blocks: project line (14px), title (15px per line), description at the bottom (14px per line).
  // Short blocks put project and title on one line so the description still gets one.
  const projectLabel = project?.title ?? "À faire";
  const description = task ? event.notes || task.notes : undefined;
  const stacked = height >= 52;
  const titleLines = height >= 80 ? 2 : 1;
  const descRows = description
    ? Math.max(0, Math.floor((height - 4 - (stacked ? 14 : 0) - titleLines * 15 - 3) / 14))
    : 0;

  return (
    <div
      data-color={event.color}
      data-event-id={event.id}
      role="button"
      tabIndex={0}
      aria-label={`${task ? `${projectLabel} · ` : ""}${event.title}, ${formatClock(event.start)} à ${formatClock(event.end)}`}
      {...anchor}
      {...(task && !virtual ? taskPeekProps(event.id) : {})}
      className={clsx(
        "ev-card group @container absolute overflow-hidden rounded-md pr-1.5 pl-2.5 text-[12px] leading-tight outline-none select-none focus-visible:ring-2 focus-visible:ring-[var(--ev)]",
        compact ? "flex items-center" : "pt-1",
        active ? "z-20 cursor-grabbing shadow-pop" : "cursor-pointer hover:z-10",
        event.done && !active && "opacity-55",
        flashing && "animate-flash",
      )}
      style={{
        top: event.start * PX_PER_MIN + 1,
        height,
        left: `calc(${(lane / lanes) * 100}% + 2px)`,
        width: `calc(${100 / lanes}% - 4px)`,
        touchAction: "manipulation",
      }}
      onPointerDown={(e) => {
        lastPointer.current = e.pointerType;
        if (e.pointerType === "touch" || e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        onPointerDown(e);
      }}
      onClick={(e) => {
        if (lastPointer.current === "touch") onOpen(e.currentTarget);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(e.currentTarget);
        }
      }}
    >
      {compact ? (
        <div className="flex min-w-0 items-center gap-1.5">
          <EventIcon icon={event.icon} className="size-3 shrink-0" />
          <span className={clsx("truncate font-medium", event.done && "line-through")}>{event.title}</span>
          {task && <span className="min-w-0 shrink-[3] truncate opacity-60">{projectLabel}</span>}
          {routine && routine.steps.length > 0 && (
            <span className="shrink-0 font-mono text-[10.5px] tabular-nums opacity-70">
              {stepsDone}/{routine.steps.length}
            </span>
          )}
          <span className="shrink-0 font-mono text-[10.5px] tabular-nums opacity-70">
            {formatClock(event.start)}
          </span>
        </div>
      ) : task ? (
        <div className="flex h-full min-w-0 flex-col">
          {stacked ? (
            <>
              <span className="flex min-w-0 items-center gap-1 pr-4 text-[10.5px] leading-[14px] opacity-75">
                <EventIcon icon={event.icon} className="size-2.5 shrink-0" />
                <span className="truncate font-medium">{projectLabel}</span>
                <span className="hidden shrink-0 font-mono tabular-nums @min-[9rem]:inline">
                  · {formatClock(event.start)} – {formatClock(event.end)}
                </span>
              </span>
              <span
                className={clsx(
                  "font-medium leading-[15px]",
                  titleLines === 2 ? "line-clamp-2" : "line-clamp-1",
                  event.done && "line-through",
                )}
              >
                {event.title}
              </span>
            </>
          ) : (
            <span className="flex min-w-0 items-center gap-1.5 pr-4 leading-[15px]">
              <EventIcon icon={event.icon} className="size-3 shrink-0" />
              <span className={clsx("truncate font-medium", event.done && "line-through")}>{event.title}</span>
              <span className="min-w-0 shrink-[3] truncate text-[10.5px] opacity-70">{projectLabel}</span>
            </span>
          )}
          {descRows > 0 && (
            <span
              className="mt-auto mb-[3px] line-clamp-1 text-[11px] leading-[14px] whitespace-pre-line opacity-65"
              style={{ WebkitLineClamp: descRows }}
            >
              {description}
            </span>
          )}
        </div>
      ) : (
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex min-w-0 items-start gap-1.5 pr-4">
            <EventIcon icon={event.icon} className="mt-px size-3.5 shrink-0" />
            <span className={clsx("line-clamp-2 font-medium", event.done && "line-through")}>
              {event.title}
            </span>
          </div>
          <span className="flex items-center gap-1 font-mono text-[10.5px] tabular-nums opacity-70">
            {routine && <Repeat className="size-2.5 shrink-0" />}
            {formatClock(event.start)} – {formatClock(event.end)}
            {routine && routine.steps.length > 0 && ` · ${stepsDone}/${routine.steps.length}`}
          </span>
          {routine && stepRows > 0 && <StepPreview routine={routine} checked={checked} rows={stepRows} />}
          {!routine && event.notes && duration >= 90 && (
            <span className="mt-0.5 line-clamp-2 text-[11px] opacity-60">{event.notes}</span>
          )}
        </div>
      )}

      {!compact && (
        <button
          type="button"
          aria-label={event.done ? "Marquer comme à faire" : "Marquer comme terminé"}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleDone();
          }}
          className={clsx(
            "absolute top-1 right-1 flex size-4 items-center justify-center rounded-full border transition",
            event.done
              ? "ev-dot border-transparent text-white"
              : "border-current opacity-0 group-hover:opacity-60 hover:!opacity-100 focus-visible:opacity-100",
          )}
        >
          {event.done && <Check className="size-2.5" strokeWidth={3} />}
        </button>
      )}

      <div
        aria-hidden
        onPointerDown={(e) => {
          if (e.pointerType === "touch" || e.button !== 0) return;
          e.preventDefault();
          e.stopPropagation();
          onResizeDown();
        }}
        className="absolute inset-x-0 bottom-0 h-1.5 cursor-ns-resize"
      />
    </div>
  );
}

/** A routine's steps under its title, as many as the block can hold. */
function StepPreview({ routine, checked, rows }: { routine: Routine; checked?: string[]; rows: number }) {
  const overflow = routine.steps.length > rows;
  const shown = routine.steps.slice(0, overflow ? rows - 1 : rows);
  return (
    <ul className="mt-1 space-y-px">
      {shown.map((step) => {
        const isChecked = checked?.includes(step.id);
        return (
          <li key={step.id} className="flex h-[15px] min-w-0 items-center gap-1.5 text-[11px]">
            <span
              className={clsx(
                "flex size-2.5 shrink-0 items-center justify-center rounded-full border",
                isChecked ? "ev-dot border-transparent text-white" : "border-current opacity-50",
              )}
            >
              {isChecked && <Check className="size-2" strokeWidth={4} />}
            </span>
            <span className={clsx("truncate", isChecked && "line-through opacity-60")}>{step.title}</span>
          </li>
        );
      })}
      {overflow && (
        <li className="h-[15px] pl-4 text-[11px] opacity-60">+{routine.steps.length - shown.length} autres</li>
      )}
    </ul>
  );
}

function Ghost({
  start,
  end,
  color,
  title,
}: {
  start: number;
  end: number;
  color: ColorKey;
  title: string;
}) {
  return (
    <div
      data-color={color}
      className="ev-soft pointer-events-none absolute inset-x-0.5 z-10 overflow-hidden rounded-md border border-dashed border-[var(--ev)] px-2 py-1 text-[12px] leading-tight"
      style={{ top: start * PX_PER_MIN + 1, height: Math.max((end - start) * PX_PER_MIN - 2, 14) }}
    >
      {title && <div className="ev-text truncate font-medium">{title}</div>}
      <div className="ev-text font-mono text-[10.5px] tabular-nums opacity-80">
        {formatClock(start)} – {formatClock(end)}
      </div>
    </div>
  );
}
