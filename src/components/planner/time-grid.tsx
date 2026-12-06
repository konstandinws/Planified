"use client";

import clsx from "clsx";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Check } from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { EventIcon } from "@/components/ui/primitives";
import { layoutDay } from "@/lib/layout";
import { clamp, formatClock, fromDateKey, MINUTES_IN_DAY, snap, SNAP } from "@/lib/time";
import type { ColorKey, DateKey, PlanEvent } from "@/lib/types";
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
  const updateEvent = usePlanner((s) => s.updateEvent);
  const addEvent = usePlanner((s) => s.addEvent);
  const setView = usePlanner((s) => s.setView);
  const editor = useUI((s) => s.editor);
  const draggedTemplate = useUI((s) => s.draggedTemplate);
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

  const startCreate = (date: DateKey, e: ReactPointerEvent) => {
    const col = columns.current.get(date);
    if (!col) return;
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

  const startMove = (event: PlanEvent, e: ReactPointerEvent) => {
    const col = columns.current.get(event.date);
    if (!col) return;
    const duration = event.end - event.start;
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
        const [date, el] = columnAt(ev.clientX) ?? [prev.date, columns.current.get(prev.date) ?? col];
        const start = clamp(snap(minuteAt(el, ev.clientY) - prev.grab), 0, MINUTES_IN_DAY - duration);
        return { ...prev, moved, date, start, end: start + duration };
      },
      (final) => {
        if (!final.moved) useUI.getState().openEvent(event.id);
        else updateEvent(event.id, { date: final.date, start: final.start, end: final.end });
      },
    );
  };

  const startResize = (event: PlanEvent) => {
    const col = columns.current.get(event.date);
    if (!col) return;
    track<Of<"resize">>(
      { type: "resize", id: event.id, date: event.date, start: event.start, end: event.end },
      (prev, ev) => ({
        ...prev,
        end: clamp(snap(minuteAt(col, ev.clientY)), prev.start + SNAP, MINUTES_IN_DAY),
      }),
      (final) => updateEvent(event.id, { end: final.end }),
    );
  };

  const dropTemplate = (date: DateKey, start: number) => {
    const t = useUI.getState().draggedTemplate;
    if (!t) return;
    const ev = addEvent({
      title: t.title,
      date,
      start,
      end: Math.min(MINUTES_IN_DAY, start + t.duration),
      color: t.color,
      icon: t.icon,
      templateId: t.id,
    });
    useUI.getState().setDraggedTemplate(null);
    useUI.getState().flash(ev.id);
  };

  // Events as currently displayed (a dragged event follows the pointer).
  const byDate = useMemo(() => {
    const map = new Map<DateKey, PlanEvent[]>(dates.map((d) => [d, []]));
    for (const e of events) {
      const live =
        interaction && interaction.type !== "create" && interaction.id === e.id
          ? { ...e, date: interaction.date, start: interaction.start, end: interaction.end }
          : e;
      map.get(live.date)?.push(live);
    }
    return map;
  }, [events, dates, interaction]);

  const activeId = interaction && interaction.type !== "create" ? interaction.id : null;

  return (
    <div
      ref={scrollRef}
      className="scroll-slim relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
      style={{ ["--hour" as string]: `${HOUR_PX}px` }}
    >
      {isWeek && (
        <div className="sticky top-0 z-30 flex border-b border-line bg-surface/90 backdrop-blur">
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
                <span className="text-[11px] font-medium uppercase tracking-wide text-faint">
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

      <div className="relative flex" style={{ height: 24 * HOUR_PX }}>
        {/* Hour gutter */}
        <div className="relative w-14 shrink-0 select-none">
          {HOURS.slice(1).map((h) => (
            <span
              key={h}
              className="absolute right-2 -translate-y-1/2 font-mono text-[10.5px] tabular-nums text-faint"
              style={{ top: h * HOUR_PX }}
            >
              {String(h).padStart(2, "0")}:00
            </span>
          ))}
          {dates.includes(today) && (
            <span
              className="absolute right-1 z-10 -translate-y-1/2 rounded-md bg-now px-1 py-px font-mono text-[10px] font-semibold tabular-nums text-white"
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
          if (draggedTemplate && dropAt?.date === d) {
            ghosts.push({
              start: dropAt.start,
              end: dropAt.start + draggedTemplate.duration,
              color: draggedTemplate.color,
              title: draggedTemplate.title,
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
                const t = useUI.getState().draggedTemplate;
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
                if (dropAt?.date === d) dropTemplate(d, dropAt.start);
                setDropAt(null);
              }}
            >
              {layoutDay(dayEvents).map(({ item, lane, lanes }) => (
                <EventCard
                  key={item.id}
                  event={item}
                  lane={lane}
                  lanes={lanes}
                  active={activeId === item.id}
                  flashing={flashId === item.id}
                  onPointerDown={(e) => startMove(item, e)}
                  onResizeDown={() => startResize(item)}
                />
              ))}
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
          <span className="absolute -left-1 -top-1 size-2 rounded-full bg-now" />
        </div>
      )}
    </div>
  );
}

function EventCard({
  event,
  lane,
  lanes,
  active,
  flashing,
  onPointerDown,
  onResizeDown,
}: {
  event: PlanEvent;
  lane: number;
  lanes: number;
  active: boolean;
  flashing: boolean;
  onPointerDown: (e: ReactPointerEvent) => void;
  onResizeDown: () => void;
}) {
  const toggleDone = usePlanner((s) => s.toggleDone);
  const lastPointer = useRef<string>("mouse");
  const duration = event.end - event.start;
  const compact = duration < 45;
  const open = () => useUI.getState().openEvent(event.id);

  return (
    <div
      data-color={event.color}
      data-event-id={event.id}
      role="button"
      tabIndex={0}
      aria-label={`${event.title}, ${formatClock(event.start)} à ${formatClock(event.end)}`}
      className={clsx(
        "ev-card group absolute select-none overflow-hidden rounded-md pr-1.5 pl-2.5 text-[12px] leading-tight outline-none focus-visible:ring-2 focus-visible:ring-[var(--ev)]",
        compact ? "flex items-center" : "pt-1",
        active ? "z-20 cursor-grabbing shadow-pop" : "cursor-pointer hover:z-10",
        event.done && !active && "opacity-55",
        flashing && "animate-flash",
      )}
      style={{
        top: event.start * PX_PER_MIN + 1,
        height: Math.max(duration * PX_PER_MIN - 2, 14),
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
      onClick={() => {
        if (lastPointer.current === "touch") open();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
    >
      {compact ? (
        <div className="flex min-w-0 items-center gap-1.5">
          <EventIcon icon={event.icon} className="size-3 shrink-0" />
          <span className={clsx("truncate font-medium", event.done && "line-through")}>
            {event.title}
          </span>
          <span className="shrink-0 font-mono text-[10.5px] tabular-nums opacity-70">
            {formatClock(event.start)}
          </span>
        </div>
      ) : (
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex min-w-0 items-start gap-1.5 pr-4">
            <EventIcon icon={event.icon} className="mt-px size-3.5 shrink-0" />
            <span className={clsx("line-clamp-2 font-medium", event.done && "line-through")}>
              {event.title}
            </span>
          </div>
          <span className="font-mono text-[10.5px] tabular-nums opacity-70">
            {formatClock(event.start)} – {formatClock(event.end)}
          </span>
          {event.notes && duration >= 90 && (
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
            toggleDone(event.id);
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
