"use client";

import clsx from "clsx";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CALENDAR_HREF } from "@/components/shell/nav";
import { IconButton } from "@/components/ui/primitives";
import { formatDuration, formatLongDate, formatWeekRange, fromDateKey, shiftDateKey, weekDateKeys } from "@/lib/time";
import type { DateKey } from "@/lib/types";
import { totalOf, WORK_STATUSES, workReport, type WorkStatus, type WorkTotals } from "@/lib/work";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";

const LABEL: Record<WorkStatus, string> = { done: "Accompli", missed: "Manqué", upcoming: "À venir" };
const FILL: Record<WorkStatus, string> = { done: "bg-accent", missed: "bg-now", upcoming: "bg-faint/50" };

const CHART_HEIGHT = 128;
const GAP = 2;
const MAX_TASKS = 6;

const fmt = (minutes: number) => (minutes ? formatDuration(minutes) : "0h");

const breakdown = (t: WorkTotals) =>
  WORK_STATUSES.filter((s) => t[s] > 0)
    .map((s) => `${LABEL[s]} ${formatDuration(t[s])}`)
    .join(" · ");

/**
 * Work time on the home page: time spent on tasks (calendar blocks linked to a task),
 * per day and per task, split between accompli, manqué and à venir.
 */
export function WorkStats({ today, nowMinutes }: { today: DateKey; nowMinutes: number }) {
  const events = usePlanner((s) => s.events);
  const [weekOffset, setWeekOffset] = useState(0);
  const dates = useMemo(() => weekDateKeys(shiftDateKey(today, weekOffset * 7)), [today, weekOffset]);
  const report = useMemo(() => workReport(events, dates, today, nowMinutes), [events, dates, today, nowMinutes]);

  const { total } = report;
  const past = total.done + total.missed;
  const empty = totalOf(total) === 0;
  const weekLabel =
    weekOffset === 0 ? "Cette semaine" : weekOffset === -1 ? "Semaine dernière" : weekOffset === 1 ? "Semaine prochaine" : formatWeekRange(dates);

  return (
    <section className="min-w-0">
      <div className="mb-5 flex items-center gap-2 border-b border-line-soft pb-1.5">
        <h3 className="text-[13px] font-semibold">Temps de travail</h3>
        <span className="truncate text-xs text-faint" title={formatWeekRange(dates)}>
          {weekLabel}
        </span>
        <span className="ml-auto flex items-center gap-0.5">
          {weekOffset !== 0 && (
            <button
              type="button"
              onClick={() => setWeekOffset(0)}
              className="mr-1 h-7 rounded-md px-1.5 text-xs text-muted transition hover:text-fg"
            >
              Cette semaine
            </button>
          )}
          <IconButton label="Semaine précédente" onClick={() => setWeekOffset((w) => w - 1)} className="size-7">
            <ChevronLeft className="size-4" />
          </IconButton>
          <IconButton label="Semaine suivante" onClick={() => setWeekOffset((w) => w + 1)} className="size-7">
            <ChevronRight className="size-4" />
          </IconButton>
        </span>
      </div>

      {empty ? (
        <p className="px-1.5 py-2 text-[13px] leading-relaxed text-faint">
          Aucune tâche planifiée sur cette semaine. Glisse une tâche dans le calendrier : le temps passé dessus
          s&apos;affichera ici, par jour et par tâche.{" "}
          <Link
            href={CALENDAR_HREF}
            onClick={() => useUI.getState().setCalendarPanel("tasks")}
            className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
          >
            Planifier des tâches <ArrowRight className="size-3" />
          </Link>
        </p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
            <Stat
              status="done"
              value={fmt(total.done)}
              sub={past ? `${Math.round((total.done / past) * 100)} % du temps écoulé` : "Rien d'écoulé encore"}
            />
            <Stat status="missed" value={fmt(total.missed)} sub="Passé sans être coché" />
            <Stat status="upcoming" value={fmt(total.upcoming)} sub="Encore planifié" />
            <Stat
              label="Par jour"
              value={report.elapsedDays ? fmt(Math.round(total.done / report.elapsedDays)) : "—"}
              sub={report.elapsedDays ? "Accompli, en moyenne" : "Semaine à venir"}
            />
          </dl>

          <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-14">
            <div className="min-w-0">
              <h4 className="mb-3 text-[12px] font-medium text-muted">Par jour</h4>
              <DailyChart days={report.days} today={today} />
            </div>
            <div className="min-w-0">
              <h4 className="mb-3 text-[12px] font-medium text-muted">
                Par tâche <span className="text-faint tabular-nums">{report.tasks.length}</span>
              </h4>
              <TaskBreakdown rows={report.tasks} />
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function Stat({ status, label, value, sub }: { status?: WorkStatus; label?: string; value: string; sub: string }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-[12px] text-muted">
        {status && <span aria-hidden className={clsx("size-2 shrink-0 rounded-[2px]", FILL[status])} />}
        {label ?? (status && LABEL[status])}
      </dt>
      <dd className="mt-1 text-2xl font-semibold tracking-tight">{value}</dd>
      <dd className="mt-0.5 truncate text-[11.5px] text-faint">{sub}</dd>
    </div>
  );
}

/** One column per day: accompli at the bottom, then manqué, then à venir. Click opens the day. */
function DailyChart({ days, today }: { days: (WorkTotals & { date: DateKey })[]; today: DateKey }) {
  const router = useRouter();
  // Scale to the busiest day, rounded up to the hour (at least 2h so short days don't look full).
  const scale = Math.max(120, Math.ceil(Math.max(...days.map(totalOf)) / 60) * 60);
  const px = (minutes: number) => (minutes / scale) * CHART_HEIGHT;

  return (
    <div>
      <div className="flex">
        <div className="relative w-9 shrink-0 font-mono text-[10.5px] text-faint tabular-nums" style={{ height: CHART_HEIGHT }}>
          <span className="absolute top-0 right-2 -translate-y-1/2">{formatDuration(scale)}</span>
          <span className="absolute top-1/2 right-2 -translate-y-1/2">{formatDuration(scale / 2)}</span>
        </div>
        <div className="relative grid flex-1 grid-cols-7 border-b border-line" style={{ height: CHART_HEIGHT }}>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 border-t border-line-soft" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-line-soft" />
          {days.map((d, i) => {
            const parts = WORK_STATUSES.filter((s) => d[s] > 0);
            const total = totalOf(d);
            const long = formatLongDate(d.date);
            return (
              <button
                key={d.date}
                type="button"
                onClick={() => {
                  useUI.getState().setSelectedDate(d.date);
                  router.push(CALENDAR_HREF);
                }}
                aria-label={`${long} : ${total ? breakdown(d) : "rien de planifié"}. Ouvrir dans le calendrier.`}
                className="group relative flex items-end justify-center outline-none"
              >
                <span className="absolute inset-x-0.5 inset-y-0 rounded-md transition group-hover:bg-subtle/70 group-focus-visible:bg-subtle" />
                <span className="relative flex w-full max-w-6 flex-col-reverse">
                  {parts.map((s, k) => (
                    <span
                      key={s}
                      className={clsx(FILL[s], k === parts.length - 1 && "rounded-t-[4px]")}
                      // A 2px surface gap between segments, taken from the segment so totals stay true.
                      style={{ height: Math.max(1, px(d[s]) - (k > 0 ? GAP : 0)), marginTop: k < parts.length - 1 ? GAP : 0 }}
                    />
                  ))}
                  <Tooltip align={i < 2 ? "left" : i > 4 ? "right" : "center"} title={long} totals={d} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="ml-9 grid grid-cols-7">
        {days.map((d) => {
          const isToday = d.date === today;
          const total = totalOf(d);
          return (
            <div key={d.date} className="pt-1.5 text-center leading-tight">
              <div className={clsx("text-[11px]", isToday ? "font-semibold text-fg" : "text-faint")}>
                {isToday ? "Auj." : format(fromDateKey(d.date), "EEE d", { locale: fr }).replace(".", "")}
              </div>
              <div className={clsx("mt-0.5 text-[11.5px] tabular-nums", total ? "text-muted" : "text-faint")}>
                {total ? formatDuration(total) : "—"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Tooltip({ title, totals, align }: { title: string; totals: WorkTotals; align: "left" | "center" | "right" }) {
  const total = totalOf(totals);
  return (
    <span
      role="tooltip"
      className={clsx(
        "pointer-events-none absolute bottom-full z-10 mb-2 hidden w-max min-w-36 rounded-lg border border-line bg-surface px-3 py-2 text-left text-xs shadow-pop group-hover:block group-focus-visible:block",
        align === "left" && "left-0",
        align === "right" && "right-0",
        align === "center" && "left-1/2 -translate-x-1/2",
      )}
    >
      <span className="block font-medium text-fg">{title}</span>
      {total === 0 ? (
        <span className="mt-1 block text-faint">Aucune tâche planifiée</span>
      ) : (
        <span className="mt-1.5 block space-y-1">
          {WORK_STATUSES.filter((s) => totals[s] > 0).map((s) => (
            <span key={s} className="flex items-center gap-2">
              <span aria-hidden className={clsx("size-2 shrink-0 rounded-[2px]", FILL[s])} />
              <span className="text-muted">{LABEL[s]}</span>
              <span className="ml-auto pl-3 text-fg tabular-nums">{formatDuration(totals[s])}</span>
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

/** Time per task, bars scaled to the task with the most time. Click opens the task. */
function TaskBreakdown({ rows }: { rows: (WorkTotals & { taskId: string })[] }) {
  const tasks = usePlanner((s) => s.tasks);
  const projects = usePlanner((s) => s.projects);
  const [showAll, setShowAll] = useState(false);
  const taskById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const max = Math.max(...rows.map(totalOf));
  const shown = showAll ? rows : rows.slice(0, MAX_TASKS);

  return (
    <div>
      <ul className="-mx-1.5 space-y-0.5">
        {shown.map((row) => {
          const task = taskById.get(row.taskId);
          const project = task?.projectId ? projectById.get(task.projectId) : undefined;
          const total = totalOf(row);
          const parts = WORK_STATUSES.filter((s) => row[s] > 0);
          return (
            <li key={row.taskId}>
              <button
                type="button"
                disabled={!task}
                onClick={() => task && useUI.getState().setTaskEditor(task.id)}
                title={breakdown(row)}
                className="w-full rounded-lg px-1.5 py-1.5 text-left transition hover:bg-subtle/70"
              >
                <span className="flex min-w-0 items-baseline gap-2">
                  <span
                    data-color={project?.color ?? "amber"}
                    aria-hidden
                    className="ev-dot size-1.5 shrink-0 -translate-y-px rounded-full"
                  />
                  <span className={clsx("truncate text-[13px]", task?.done ? "text-muted" : "text-fg")}>
                    {task?.title ?? "Tâche supprimée"}
                  </span>
                  <span className="min-w-0 shrink-[3] truncate text-[11.5px] text-faint">
                    {project?.title ?? "À faire"}
                  </span>
                  <span className="ml-auto shrink-0 pl-2 text-[12px] text-muted tabular-nums">
                    {fmt(row.done)} <span className="text-faint">/ {formatDuration(total)}</span>
                  </span>
                </span>
                <span
                  className="mt-1.5 flex h-2 gap-[2px] overflow-hidden rounded-full"
                  style={{ width: `${Math.max(4, (total / max) * 100)}%` }}
                >
                  {parts.map((s) => (
                    <span key={s} className={FILL[s]} style={{ flex: `${row[s]} 1 0` }} />
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {rows.length > MAX_TASKS && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="mt-1 text-xs text-faint transition hover:text-muted"
        >
          {showAll ? "Afficher moins" : `+${rows.length - MAX_TASKS} autres`}
        </button>
      )}
    </div>
  );
}
