"use client";

import clsx from "clsx";
import { CalendarCheck2, Pencil, Plus } from "lucide-react";
import { EventIcon, IconButton } from "@/components/ui/primitives";
import { findFreeSlot, formatClock, formatDuration, fromDateKey, MINUTES_IN_DAY } from "@/lib/time";
import type { DateKey, Template } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { DayPanel } from "./day-panel";
import { MiniCalendar } from "./mini-calendar";

export function Sidebar({
  today,
  selectedDate,
  nowMinutes,
  onNavigate,
  withDayPanel,
}: {
  today: DateKey;
  selectedDate: DateKey;
  nowMinutes: number;
  /** Called after picking a date (closes the mobile drawer). */
  onNavigate?: () => void;
  /** Show the day panel inside the sidebar (screens without the right column). */
  withDayPanel?: boolean;
}) {
  const templates = usePlanner((s) => s.templates);
  const selected = fromDateKey(selectedDate);

  const addFromTemplate = (t: Template) => {
    const { events, addEvent, removeEvent } = usePlanner.getState();
    const dayEvents = events.filter((e) => e.date === selectedDate);
    const from = selectedDate === today ? nowMinutes : 8 * 60;
    const start = findFreeSlot(dayEvents, t.duration, from);
    const end = Math.min(MINUTES_IN_DAY, start + t.duration);
    const ev = addEvent({
      title: t.title,
      date: selectedDate,
      start,
      end,
      color: t.color,
      icon: t.icon,
      templateId: t.id,
    });
    const ui = useUI.getState();
    ui.flash(ev.id);
    ui.showToast(`${t.title} · ${formatClock(start)} – ${formatClock(end)}`, () => removeEvent(ev.id));
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2.5 px-5">
        <span className="flex size-7 items-center justify-center rounded-lg bg-fg text-bg">
          <CalendarCheck2 className="size-4" strokeWidth={2.2} />
        </span>
        <span className="text-[15px] font-semibold tracking-tight">Planified</span>
      </div>

      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-4 pb-6">
        <div className="px-1 pt-2">
          <MiniCalendar
            key={`${selected.getFullYear()}-${selected.getMonth()}`}
            selected={selectedDate}
            today={today}
            onSelect={(d) => {
              useUI.getState().setSelectedDate(d);
              onNavigate?.();
            }}
          />
        </div>

        <section className="mt-6">
          <div className="mb-1.5 flex items-center justify-between px-1">
            <h2 className="text-[11px] font-medium tracking-wide text-faint uppercase">Activités</h2>
            <IconButton
              label="Nouvelle activité"
              onClick={() => useUI.getState().setTemplateEditor({ mode: "create" })}
              className="size-6"
            >
              <Plus className="size-3.5" />
            </IconButton>
          </div>

          <ul className="space-y-0.5">
            {templates.map((t) => (
              <li key={t.id}>
                <div
                  data-color={t.color}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "copy";
                    e.dataTransfer.setData("text/plain", t.title);
                    useUI.getState().setDraggedTemplate(t);
                  }}
                  onDragEnd={() => useUI.getState().setDraggedTemplate(null)}
                  className="group flex cursor-grab items-center rounded-lg transition hover:bg-subtle active:cursor-grabbing"
                >
                  <button
                    type="button"
                    onClick={() => addFromTemplate(t)}
                    title="Ajouter au prochain créneau libre (ou glisser sur le calendrier)"
                    className="flex min-w-0 flex-1 items-center gap-2.5 px-1.5 py-1.5 text-left"
                  >
                    <span className="ev-soft ev-text flex size-7 shrink-0 items-center justify-center rounded-md">
                      <EventIcon icon={t.icon} className="size-3.5" />
                    </span>
                    <span className="truncate text-[13px] font-medium">{t.title}</span>
                    <span className="ml-auto shrink-0 font-mono text-[11px] text-faint tabular-nums">
                      {formatDuration(t.duration)}
                    </span>
                  </button>
                  <IconButton
                    label={`Modifier ${t.title}`}
                    onClick={() => useUI.getState().setTemplateEditor({ mode: "edit", template: t })}
                    className="mr-0.5 size-7 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                  >
                    <Pencil className="size-3" />
                  </IconButton>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 px-1 text-[11.5px] leading-relaxed text-faint">
            Clique pour placer au prochain créneau libre, ou glisse sur le calendrier.
          </p>
        </section>

        {withDayPanel && (
          <div className={clsx("mt-6 border-t border-line pt-5")}>
            <DayPanel today={today} selectedDate={selectedDate} />
          </div>
        )}
      </div>
    </div>
  );
}
