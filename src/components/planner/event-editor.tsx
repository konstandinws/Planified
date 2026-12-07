"use client";

import clsx from "clsx";
import { ArrowRight, Check, CornerDownLeft, ListChecks, MessageSquare, Repeat, Trash2, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { ColorPicker, EventIcon, IconButton, Kbd, Modal } from "@/components/ui/primitives";
import { CALENDAR_HREF } from "@/components/shell/nav";
import { useClock } from "@/hooks/use-clock";
import {
  clamp,
  formatClock,
  formatDuration,
  formatLongDate,
  formatRelativeDay,
  MINUTES_IN_DAY,
  parseClock,
  SNAP,
} from "@/lib/time";
import type { EventDraft, PlanEvent } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";

const QUICK_DURATIONS = [15, 30, 45, 60, 90, 120];

/** <input type="time"> can't show 24:00. */
const timeInputValue = (m: number) => formatClock(Math.min(m, MINUTES_IN_DAY - 1));

export function EventEditor() {
  const editor = useUI((s) => s.editor);
  const close = useUI((s) => s.closeEditor);
  const existing = usePlanner((s) =>
    editor?.mode === "edit" ? s.events.find((e) => e.id === editor.id) : undefined,
  );

  const initial = editor?.mode === "create" ? editor.draft : existing;
  const formKey =
    editor?.mode === "edit" ? editor.id : `${initial?.date}-${initial?.start}-${initial?.end}`;

  return (
    <Modal
      open={Boolean(editor && initial)}
      onClose={close}
      label={editor?.mode === "create" ? "Nouvel événement" : "Modifier l'événement"}
    >
      {initial && <EditorForm key={formKey} initial={initial} existing={existing} onClose={close} />}
    </Modal>
  );
}

function EditorForm({
  initial,
  existing,
  onClose,
}: {
  initial: EventDraft;
  existing?: PlanEvent;
  onClose: () => void;
}) {
  const templates = usePlanner((s) => s.templates);
  const routines = usePlanner((s) => s.routines);
  const linkedTask = usePlanner((s) =>
    initial.taskId ? s.tasks.find((t) => t.id === initial.taskId) : undefined,
  );
  const linkedProject = usePlanner((s) =>
    linkedTask?.projectId ? s.projects.find((p) => p.id === linkedTask.projectId) : undefined,
  );
  const { addEvent, updateEvent, removeEvent, restoreEvent } = usePlanner.getState();
  const { today } = useClock();
  const router = useRouter();
  const onCalendar = usePathname() === CALENDAR_HREF;
  const [form, setForm] = useState<EventDraft>({ ...initial, notes: initial.notes ?? "" });
  const set = (patch: Partial<EventDraft>) => setForm((f) => ({ ...f, ...patch }));
  const duration = form.end - form.start;
  const linkedRoutine = routines.find((r) => r.id === form.routineId);

  const setStart = (value: string) => {
    const start = parseClock(value);
    if (start === null) return;
    const s = clamp(start, 0, MINUTES_IN_DAY - SNAP);
    set({ start: s, end: Math.min(MINUTES_IN_DAY, s + duration) });
  };
  const setEnd = (value: string) => {
    const end = parseClock(value);
    if (end === null) return;
    set({ end: end <= form.start ? Math.min(MINUTES_IN_DAY, form.start + SNAP) : end });
  };

  const save = (e?: FormEvent) => {
    e?.preventDefault();
    const data = { ...form, title: form.title.trim() || "Sans titre", notes: form.notes?.trim() || undefined };
    if (existing) {
      updateEvent(existing.id, data);
    } else {
      const ev = addEvent(data);
      const ui = useUI.getState();
      ui.flash(ev.id);
      if (!onCalendar) {
        ui.showToast(`Planifié · ${formatRelativeDay(ev.date, today)} ${formatClock(ev.start)}`, {
          label: "Voir",
          run: () => {
            useUI.getState().setSelectedDate(ev.date);
            router.push(CALENDAR_HREF);
          },
        });
      }
    }
    onClose();
  };

  const remove = () => {
    if (!existing) return;
    removeEvent(existing.id);
    useUI.getState().showUndo(`« ${existing.title} » supprimé`, () => restoreEvent(existing));
    onClose();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
  };

  return (
    <form onSubmit={save} onKeyDown={onKeyDown} data-color={form.color}>
      <div className="flex items-start gap-3 px-5 pt-5">
        <span className="ev-dot mt-2.5 size-2.5 shrink-0 rounded-full" />
        <input
          autoFocus
          value={form.title}
          onChange={(e) => set({ title: e.target.value })}
          placeholder="Que veux-tu faire ?"
          className="min-w-0 flex-1 bg-transparent text-lg font-semibold tracking-tight outline-none placeholder:text-faint"
        />
        <IconButton label="Fermer" onClick={onClose} className="-mt-0.5 -mr-2">
          <X className="size-4" />
        </IconButton>
      </div>

      {linkedTask && (
        <div className="mt-1.5 px-5 pl-[2.6rem] text-xs text-muted">
          <div className="flex min-w-0 items-center gap-1.5">
            <ListChecks className="size-3.5 shrink-0" />
            <span className="truncate">
              {linkedProject ? `${linkedProject.title} › ` : ""}
              {linkedTask.title}
            </span>
            {existing && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  useUI.getState().setTaskEditor(linkedTask.id);
                }}
                className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-md px-1.5 py-0.5 font-medium text-muted transition hover:bg-subtle hover:text-fg"
              >
                Ouvrir la tâche
                {!!linkedTask.comments?.length && (
                  <span className="inline-flex items-center gap-0.5 font-normal text-faint tabular-nums">
                    <MessageSquare className="size-3" />
                    {linkedTask.comments.length}
                  </span>
                )}
              </button>
            )}
          </div>
          {linkedTask.notes && (
            <p className="mt-1 line-clamp-6 whitespace-pre-line text-faint">{linkedTask.notes}</p>
          )}
          <p className="mt-1 text-faint">La cocher ici la coche aussi dans Tâches.</p>
        </div>
      )}

      {linkedRoutine && (
        <p data-color={linkedRoutine.color} className="mt-1.5 flex items-center gap-1.5 px-5 pl-[2.6rem] text-xs text-muted">
          <Repeat className="ev-text size-3.5 shrink-0" />
          <span className="truncate">
            Séance de « {linkedRoutine.title} » — la cocher compte pour la routine
          </span>
        </p>
      )}

      {!existing && !initial.taskId && routines.length + templates.length > 0 && (
        <div className="scroll-slim mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1">
          {routines.map((r) => (
            <button
              key={r.id}
              type="button"
              data-color={r.color}
              title="Séance de routine"
              onClick={() =>
                set({
                  title: r.title,
                  color: r.color,
                  icon: r.icon,
                  routineId: r.id,
                  templateId: undefined,
                  end: Math.min(MINUTES_IN_DAY, form.start + r.duration),
                })
              }
              className={clsx(
                "ev-soft ev-text inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition hover:brightness-95",
                form.routineId === r.id && "ring-1 ring-[var(--ev)]",
              )}
            >
              <Repeat className="size-3" />
              {r.title}
            </button>
          ))}
          {routines.length > 0 && templates.length > 0 && (
            <span aria-hidden className="mx-0.5 w-px shrink-0 self-stretch bg-line" />
          )}
          {templates.map((t) => (
            <button
              key={t.id}
              type="button"
              data-color={t.color}
              onClick={() =>
                set({
                  title: t.title,
                  color: t.color,
                  icon: t.icon,
                  templateId: t.id,
                  routineId: undefined,
                  end: Math.min(MINUTES_IN_DAY, form.start + t.duration),
                })
              }
              className={clsx(
                "ev-soft ev-text inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition hover:brightness-95",
                form.templateId === t.id && "ring-1 ring-[var(--ev)]",
              )}
            >
              <EventIcon icon={t.icon} className="size-3" />
              {t.title}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 space-y-4 border-t border-line px-5 py-4">
        <Field label="Quand">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={form.date}
              onChange={(e) => e.target.value && set({ date: e.target.value })}
              className="input"
            />
            <div className="flex items-center gap-1.5">
              <input
                type="time"
                step={SNAP * 60}
                value={timeInputValue(form.start)}
                onChange={(e) => setStart(e.target.value)}
                className="input font-mono tabular-nums"
              />
              <ArrowRight className="size-3.5 text-faint" />
              <input
                type="time"
                step={SNAP * 60}
                value={timeInputValue(form.end)}
                onChange={(e) => setEnd(e.target.value)}
                className="input font-mono tabular-nums"
              />
            </div>
          </div>
          <p className="mt-1.5 text-xs text-faint">
            {formatLongDate(form.date)} · {formatDuration(duration)}
          </p>
        </Field>

        <Field label="Durée">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_DURATIONS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => set({ end: Math.min(MINUTES_IN_DAY, form.start + d) })}
                className={clsx(
                  "rounded-md border px-2.5 py-1 font-mono text-xs tabular-nums transition",
                  duration === d
                    ? "ev-soft ev-text border-transparent"
                    : "border-line text-muted hover:border-faint hover:text-fg",
                )}
              >
                {formatDuration(d)}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Couleur">
          <ColorPicker value={form.color} onChange={(color) => set({ color })} />
        </Field>

        <Field label="Notes">
          <textarea
            value={form.notes}
            onChange={(e) => set({ notes: e.target.value })}
            placeholder={
              linkedTask
                ? "Notes de cette séance (sinon le calendrier affiche la description de la tâche)"
                : "Détails, liens, objectifs…"
            }
            rows={3}
            className="input w-full resize-none py-2 leading-relaxed"
          />
        </Field>
      </div>

      <div className="flex items-center gap-2 border-t border-line px-5 py-3">
        {existing && (
          <>
            <IconButton label="Supprimer" onClick={remove} className="hover:!text-now">
              <Trash2 className="size-4" />
            </IconButton>
            <button
              type="button"
              onClick={() => set({ done: !form.done })}
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition",
                form.done ? "ev-soft ev-text" : "text-muted hover:bg-subtle hover:text-fg",
              )}
            >
              <Check className="size-3.5" strokeWidth={2.5} />
              {form.done ? "Terminé" : "Marquer terminé"}
            </button>
          </>
        )}
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-muted transition hover:bg-subtle hover:text-fg"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-fg px-3 py-1.5 text-[13px] font-medium text-bg transition hover:opacity-90"
          >
            {existing ? "Enregistrer" : "Créer"}
            <Kbd className="hidden border-transparent bg-bg/15 text-current sm:inline-flex">
              <CornerDownLeft className="size-3" aria-label="Entrée" />
            </Kbd>
          </button>
        </div>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[11px] font-medium tracking-wide text-faint uppercase">{label}</div>
      {children}
    </div>
  );
}
