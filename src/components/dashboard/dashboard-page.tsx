"use client";

import clsx from "clsx";
import { ArrowRight, PanelLeft, Plus, Repeat } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, type ReactNode } from "react";
import { toggleRoutinePopover } from "@/components/routines/routine-popover";
import { RoutineDayList } from "@/components/routines/routine-day-list";
import { CALENDAR_HREF } from "@/components/shell/nav";
import { AddTask, TASK_ADD_ID } from "@/components/tasks/add-task";
import { TaskRow } from "@/components/tasks/task-row";
import { CheckCircle, EventIcon, IconButton } from "@/components/ui/primitives";
import { useClock } from "@/hooks/use-clock";
import { dayAgenda, greeting, nextTasks, type AgendaItem } from "@/lib/dashboard";
import { logOf, routineEntries } from "@/lib/routines";
import { findFreeSlot, formatClock, formatDuration, formatLongDate, MINUTES_IN_DAY } from "@/lib/time";
import type { DateKey } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { isModalOpen, useUI } from "@/store/ui-store";
import { WorkStats } from "./work-stats";

const MAX_TASKS = 5;

/** Home: today's plan, today's routines, a few tasks, then the week's work time. */
export function DashboardPage() {
  const { today, nowMinutes } = useClock();
  const events = usePlanner((s) => s.events);
  const routines = usePlanner((s) => s.routines);
  const routineLogs = usePlanner((s) => s.routineLogs);
  const tasks = usePlanner((s) => s.tasks);

  const agenda = useMemo(
    () => dayAgenda({ events, routines, routineLogs }, today, today),
    [events, routines, routineLogs, today],
  );
  const routineCount = useMemo(() => {
    const entries = routineEntries(routines, routineLogs, events, today, today);
    const done = entries.filter((e) => logOf(routineLogs, e.routine.id, today).done).length;
    return { done, total: entries.length };
  }, [routines, routineLogs, events, today]);
  const openTasks = useMemo(() => nextTasks(tasks), [tasks]);

  useDashboardShortcuts();

  const planSomething = () => {
    const start = findFreeSlot(agenda, 60, nowMinutes);
    useUI.getState().openDraft({
      title: "",
      date: today,
      start,
      end: Math.min(MINUTES_IN_DAY, start + 60),
      color: "indigo",
    });
  };

  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-5 lg:hidden">
        <IconButton label="Menu" onClick={() => useUI.getState().setSidebarOpen(true)} className="-ml-1">
          <PanelLeft className="size-4" />
        </IconButton>
        <h1 className="text-[15px] font-semibold tracking-tight">Accueil</h1>
      </header>

      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 lg:py-12">
          <h2 className="text-2xl font-semibold tracking-tight">{greeting(nowMinutes)}</h2>
          <p className="mt-1 text-[13.5px] text-muted">{formatLongDate(today)}</p>

          <div className="mt-8 grid gap-10 lg:mt-10 lg:grid-cols-2 lg:gap-14">
            <Section
              title="Aujourd'hui"
              meta={agenda.length ? String(agenda.length) : undefined}
              href={CALENDAR_HREF}
              linkLabel="Calendrier"
              onLink={() => useUI.getState().setSelectedDate(today)}
              action={
                <button
                  type="button"
                  title="Planifier quelque chose"
                  aria-label="Planifier quelque chose"
                  onClick={planSomething}
                  className="inline-flex size-7 items-center justify-center rounded-md text-muted transition hover:bg-subtle hover:text-fg"
                >
                  <Plus className="size-4" />
                </button>
              }
            >
              <Agenda items={agenda} today={today} nowMinutes={nowMinutes} onPlan={planSomething} />
            </Section>

            <div className="space-y-10">
              <Section
                title="Routines"
                meta={routineCount.total ? `${routineCount.done}/${routineCount.total}` : undefined}
                href="/routines"
                linkLabel="Tout voir"
              >
                <RoutineDayList date={today} today={today} empty="Aucune routine aujourd'hui." />
              </Section>

              <Section
                title="À faire"
                meta={openTasks.length ? String(openTasks.length) : undefined}
                href="/taches"
                linkLabel="Tout voir"
              >
                <FewTasks tasks={openTasks} today={today} nowMinutes={nowMinutes} />
              </Section>
            </div>
          </div>

          <div className="mt-12 lg:mt-14">
            <WorkStats today={today} nowMinutes={nowMinutes} />
          </div>
        </div>
      </div>
    </>
  );
}

function Section({
  title,
  meta,
  href,
  linkLabel,
  onLink,
  action,
  children,
}: {
  title: string;
  meta?: string;
  href: string;
  linkLabel: string;
  onLink?: () => void;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0">
      <div className="mb-2 flex items-center gap-2 border-b border-line-soft pb-1.5">
        <h3 className="text-[13px] font-semibold">{title}</h3>
        {meta && <span className="text-xs text-faint tabular-nums">{meta}</span>}
        <span className="ml-auto flex items-center gap-1">
          {action}
          <Link
            href={href}
            onClick={onLink}
            className="inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs text-muted transition hover:text-fg"
          >
            {linkLabel} <ArrowRight className="size-3" />
          </Link>
        </span>
      </div>
      {children}
    </section>
  );
}

/** Today's time slots in order; what is happening now stands out, what is over fades. */
function Agenda({
  items,
  today,
  nowMinutes,
  onPlan,
}: {
  items: AgendaItem[];
  today: DateKey;
  nowMinutes: number;
  onPlan: () => void;
}) {
  if (items.length === 0) {
    return (
      <p className="px-1.5 py-2 text-[13px] text-faint">
        Rien de planifié.{" "}
        <button type="button" onClick={onPlan} className="font-medium text-accent hover:underline">
          Planifier quelque chose
        </button>
      </p>
    );
  }

  return (
    <ul className="space-y-px">
      {items.map((item) => {
        const now = item.start <= nowMinutes && nowMinutes < item.end;
        const past = item.end <= nowMinutes;
        const open = (el: HTMLElement) => {
          if (item.routineId) {
            toggleRoutinePopover(el, { routineId: item.routineId, date: today, eventId: item.eventId });
          } else {
            useUI.getState().openEvent(item.id);
          }
        };
        return (
          <li
            key={item.id}
            data-color={item.color}
            data-routine-anchor={item.routineId ? "" : undefined}
            className={clsx(
              "flex h-10 items-center gap-3 rounded-lg px-1.5 transition hover:bg-subtle/70",
              past && !item.done && "opacity-60",
            )}
          >
            <span
              className={clsx(
                "w-10 shrink-0 font-mono text-[11.5px] tabular-nums",
                now ? "font-medium text-accent" : "text-faint",
              )}
            >
              {formatClock(item.start)}
            </span>
            <span className="ev-dot h-5 w-[3px] shrink-0 rounded-full" />
            <button
              type="button"
              onClick={(e) => open(e.currentTarget.parentElement ?? e.currentTarget)}
              className="flex min-w-0 flex-1 items-center gap-2 text-left"
            >
              {item.routineId ? (
                <Repeat className="ev-text size-3.5 shrink-0" />
              ) : (
                <EventIcon icon={item.icon} className="ev-text size-3.5 shrink-0" />
              )}
              <span className={clsx("truncate text-[13.5px]", item.done && "text-faint line-through")}>
                {item.title || "Sans titre"}
              </span>
              <span className="ml-auto shrink-0 pl-2 text-[11.5px] text-faint tabular-nums">
                {now ? (
                  <span className="font-medium text-accent">En cours</span>
                ) : (
                  formatDuration(item.end - item.start)
                )}
              </span>
            </button>
            <CheckCircle
              checked={item.done}
              label={item.done ? "Marquer à faire" : "Marquer fait"}
              onToggle={() => {
                const store = usePlanner.getState();
                if (item.routineId) store.setRoutineDone(item.routineId, today, !item.done);
                else store.toggleDone(item.id);
              }}
            />
          </li>
        );
      })}
    </ul>
  );
}

/** The first few open tasks, most pressing first, and a field to add one. */
function FewTasks({
  tasks,
  today,
  nowMinutes,
}: {
  tasks: ReturnType<typeof nextTasks>;
  today: DateKey;
  nowMinutes: number;
}) {
  const projects = usePlanner((s) => s.projects);
  const flashId = useUI((s) => s.flashId);
  const shown = tasks.slice(0, MAX_TASKS);

  return (
    <div className="-mx-1">
      {shown.length > 0 && (
        <ul className="space-y-px">
          {shown.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              project={projects.find((p) => p.id === t.projectId)}
              showProject
              today={today}
              nowMinutes={nowMinutes}
              flashing={flashId === t.id}
            />
          ))}
        </ul>
      )}
      {tasks.length > MAX_TASKS && (
        <Link href="/taches" className="block px-3 py-1 text-xs text-faint transition hover:text-muted">
          +{tasks.length - MAX_TASKS} autres
        </Link>
      )}
      <AddTask today={today} placeholder="Ajouter une tâche…" />
    </div>
  );
}

/** `/` or `n` jumps to the task field. */
function useDashboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isModalOpen()) return;
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key === "/" || e.key.toLowerCase() === "n") {
        e.preventDefault();
        document.getElementById(TASK_ADD_ID)?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
