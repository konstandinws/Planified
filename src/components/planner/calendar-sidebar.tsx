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
import { placeRoutine, routineDragItem } from "@/components/routines/routine-actions";
import { TaskTray } from "./task-tray";

/** Calendar section of the sidebar: mini calendar, activities, and (in the drawer) the day panel. */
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
  const templates = usePlanner((s) => s.templates);
  const routines = usePlanner((s) => s.routines);
  const openTasks = usePlanner((s) => s.tasks.filter((t) => !t.done).length);
  const panel = useUI((s) => s.calendarPanel);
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
    ui.showUndo(`${t.title} · ${formatClock(start)} – ${formatClock(end)}`, () => removeEvent(ev.id));
  };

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
        <div className="mb-3 flex items-center gap-1.5">
          <div className="flex-1">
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
                        <span className="font-mono text-[11px] font-normal text-faint tabular-nums">{openTasks}</span>
                      )}
                    </>
                  ),
                },
              ]}
            />
          </div>
          {panel === "activities" && (
            <IconButton
              label="Nouvelle activité"
              onClick={() => useUI.getState().setTemplateEditor({ mode: "create" })}
              className="size-8 shrink-0"
            >
              <Plus className="size-4" />
            </IconButton>
          )}
        </div>

        {panel === "tasks" ? (
          <TaskTray selectedDate={selectedDate} today={today} nowMinutes={nowMinutes} />
        ) : (
          <>
            {routines.length > 0 && (
              <>
                <div className="mb-1 px-1 text-[11px] font-medium tracking-wide text-faint uppercase">Routines</div>
                <ul className="mb-3 space-y-0.5">
                  {routines.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        data-color={r.color}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = "copy";
                          e.dataTransfer.setData("text/plain", r.title);
                          useUI.getState().setDragItem(routineDragItem(r));
                        }}
                        onDragEnd={() => useUI.getState().setDragItem(null)}
                        onClick={() => placeRoutine(r, { date: selectedDate, today, nowMinutes })}
                        title="Placer une séance au prochain créneau libre (ou glisser sur le calendrier)"
                        className="flex w-full cursor-grab items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left transition hover:bg-subtle active:cursor-grabbing"
                      >
                        <span className="ev-soft ev-text flex size-7 shrink-0 items-center justify-center rounded-md">
                          <EventIcon icon={r.icon} className="size-3.5" />
                        </span>
                        <span className="truncate text-[13px] font-medium">{r.title}</span>
                        <span className="ml-auto shrink-0 font-mono text-[11px] text-faint tabular-nums">
                          {formatDuration(r.duration)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mb-1 px-1 text-[11px] font-medium tracking-wide text-faint uppercase">Activités</div>
              </>
            )}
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
            <p className="mt-2 px-1 text-[11.5px] leading-relaxed text-faint">
              Clique pour placer au prochain créneau libre, ou glisse sur le calendrier.
            </p>
          </>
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
