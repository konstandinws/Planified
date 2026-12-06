"use client";

import { Pencil, Plus } from "lucide-react";
import { EventIcon, IconButton, Segmented } from "@/components/ui/primitives";
import { useClock } from "@/hooks/use-clock";
import { findFreeSlot, formatClock, formatDuration, fromDateKey, MINUTES_IN_DAY } from "@/lib/time";
import type { Template } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI, type CalendarPanel } from "@/store/ui-store";
import { DayPanel } from "./day-panel";
import { MiniCalendar } from "./mini-calendar";
import { RoutineTray } from "./routine-tray";
import { TaskTray } from "./task-tray";

/**
 * Calendar section of the sidebar: mini calendar, then what can go on the calendar
 * (activities, tasks, routines), and in the mobile drawer the day panel.
 */
export function CalendarSidebar({
  onNavigate,
  withDayPanel,
}: {
  /** Called after picking a date (closes the mobile drawer). */
  onNavigate?: () => void;
  /** Show the day panel inside the sidebar (screens without the right column). */
  withDayPanel?: boolean;
}) {
  const { today, nowMinutes } = useClock();
  const selectedDate = useUI((s) => s.selectedDate) ?? today;
  const openTasks = usePlanner((s) => s.tasks.filter((t) => !t.done).length);
  const panel = useUI((s) => s.calendarPanel);
  const selected = fromDateKey(selectedDate);

  return (
    <>
      <div className="px-1 pt-1">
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
        <div className="mb-3">
          <Segmented<CalendarPanel>
            stretch
            value={panel}
            onChange={(p) => useUI.getState().setCalendarPanel(p)}
            options={[
              { value: "activities", label: "Activités" },
              {
                value: "tasks",
                label: (
                  <>
                    Tâches
                    {openTasks > 0 && (
                      <span className="font-mono text-[10.5px] font-normal text-faint tabular-nums">{openTasks}</span>
                    )}
                  </>
                ),
              },
              { value: "routines", label: "Routines" },
            ]}
          />
        </div>

        {panel === "activities" && <ActivityList selectedDate={selectedDate} today={today} nowMinutes={nowMinutes} />}
        {panel === "tasks" && <TaskTray selectedDate={selectedDate} today={today} nowMinutes={nowMinutes} />}
        {panel === "routines" && (
          <RoutineTray selectedDate={selectedDate} today={today} nowMinutes={nowMinutes} />
        )}
      </section>

      {withDayPanel && (
        <div className="mt-6 border-t border-line pt-5">
          <DayPanel today={today} selectedDate={selectedDate} />
        </div>
      )}
    </>
  );
}

function ActivityList({
  selectedDate,
  today,
  nowMinutes,
}: {
  selectedDate: string;
  today: string;
  nowMinutes: number;
}) {
  const templates = usePlanner((s) => s.templates);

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
    ui.showUndo(`${t.title} · ${formatClock(start)} – ${formatClock(end)}`, () => removeEvent(ev.id));
  };

  return (
    <div>
      <ul className="space-y-0.5">
        {templates.map((t) => (
          <li key={t.id}>
            <div
              data-color={t.color}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "copy";
                e.dataTransfer.setData("text/plain", t.title);
                useUI.getState().setDragItem({
                  title: t.title,
                  color: t.color,
                  icon: t.icon,
                  duration: t.duration,
                  templateId: t.id,
                });
              }}
              onDragEnd={() => useUI.getState().setDragItem(null)}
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
      <button
        type="button"
        onClick={() => useUI.getState().setTemplateEditor({ mode: "create" })}
        className="mt-1 flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-[12.5px] text-muted transition hover:bg-subtle hover:text-fg"
      >
        <Plus className="size-3.5" /> Nouvelle activité
      </button>
      <p className="mt-2 px-1 text-[11.5px] leading-relaxed text-faint">
        Clique pour placer au prochain créneau libre, ou glisse sur le calendrier.
      </p>
    </div>
  );
}
