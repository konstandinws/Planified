"use client";

import clsx from "clsx";
import { CalendarPlus, Inbox, Trash2, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { CheckCircle, EventIcon, IconButton, Kbd, Modal } from "@/components/ui/primitives";
import { useClock } from "@/hooks/use-clock";
import { dueLabel } from "@/lib/tasks";
import { shiftDateKey } from "@/lib/time";
import type { Task } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { deleteTask, planTask } from "./task-actions";

export function TaskEditor() {
  const id = useUI((s) => s.taskEditor);
  const task = usePlanner((s) => (id ? s.tasks.find((t) => t.id === id) : undefined));
  const close = () => useUI.getState().setTaskEditor(null);
  return (
    <Modal open={Boolean(task)} onClose={close} label="Tâche">
      {task && <TaskForm key={task.id} task={task} onClose={close} />}
    </Modal>
  );
}

function TaskForm({ task, onClose }: { task: Task; onClose: () => void }) {
  const { today, nowMinutes } = useClock();
  const projects = usePlanner((s) => s.projects);
  const [form, setForm] = useState({
    title: task.title,
    notes: task.notes ?? "",
    due: task.due ?? "",
    projectId: task.projectId ?? "",
    done: task.done,
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const project = projects.find((p) => p.id === form.projectId);

  const commit = () => {
    usePlanner.getState().updateTask(task.id, {
      title: form.title.trim() || task.title,
      notes: form.notes.trim() || undefined,
      due: form.due || undefined,
      projectId: form.projectId || undefined,
      done: form.done,
    });
  };

  const save = (e?: FormEvent) => {
    e?.preventDefault();
    commit();
    onClose();
  };

  const remove = () => {
    deleteTask(task);
    onClose();
  };

  const dueChips = [
    { label: "Aujourd'hui", value: today },
    { label: "Demain", value: shiftDateKey(today, 1) },
    { label: "Sans date", value: "" },
  ];

  return (
    <form
      onSubmit={save}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
      }}
      data-color={project?.color ?? "indigo"}
    >
      <div className="flex items-start gap-3 px-5 pt-5">
        <CheckCircle
          checked={form.done}
          onToggle={() => set({ done: !form.done })}
          label="Terminée"
          className="mt-1.5"
        />
        <input
          autoFocus
          value={form.title}
          onChange={(e) => set({ title: e.target.value })}
          placeholder="Titre de la tâche"
          className={clsx(
            "min-w-0 flex-1 bg-transparent text-lg font-semibold tracking-tight outline-none placeholder:text-faint",
            form.done && "text-faint line-through",
          )}
        />
        <IconButton label="Fermer" onClick={onClose} className="-mt-0.5 -mr-2">
          <X className="size-4" />
        </IconButton>
      </div>

      <div className="mt-4 space-y-4 border-t border-line px-5 py-4">
        <Field label="Échéance">
          <div className="flex flex-wrap items-center gap-1.5">
            {dueChips.map((c) => (
              <Chip key={c.label} active={form.due === c.value} onClick={() => set({ due: c.value })}>
                {c.label}
              </Chip>
            ))}
            <input
              type="date"
              value={form.due}
              onChange={(e) => set({ due: e.target.value })}
              className="input h-7 text-xs"
            />
          </div>
          {form.due && (
            <p className="mt-1.5 text-xs text-faint">{dueLabel(form.due, today).label}</p>
          )}
        </Field>

        <Field label="Projet">
          <div className="flex flex-wrap gap-1.5">
            <Chip active={!form.projectId} onClick={() => set({ projectId: "" })}>
              <Inbox className="size-3" /> Aucun
            </Chip>
            {projects.map((p) => (
              <span key={p.id} data-color={p.color} className="contents">
                <Chip active={form.projectId === p.id} onClick={() => set({ projectId: p.id })}>
                  <EventIcon icon={p.icon} className="ev-text size-3" />
                  {p.title}
                </Chip>
              </span>
            ))}
          </div>
        </Field>

        <Field label="Notes">
          <textarea
            value={form.notes}
            onChange={(e) => set({ notes: e.target.value })}
            placeholder="Détails, liens, étapes…"
            rows={4}
            className="input w-full resize-none py-2 leading-relaxed"
          />
        </Field>
      </div>

      <div className="flex items-center gap-2 border-t border-line px-5 py-3">
        <IconButton label="Supprimer" onClick={remove} className="hover:!text-now">
          <Trash2 className="size-4" />
        </IconButton>
        {!form.done && (
          <button
            type="button"
            onClick={() => {
              commit();
              planTask(
                {
                  ...task,
                  title: form.title.trim() || task.title,
                  due: form.due || undefined,
                  projectId: form.projectId || undefined,
                },
                { today, nowMinutes },
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-muted transition hover:bg-subtle hover:text-fg"
          >
            <CalendarPlus className="size-3.5" />
            Planifier
          </button>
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
            Enregistrer
            <Kbd className="hidden border-transparent bg-white/15 text-current sm:inline-flex">↵</Kbd>
          </button>
        </div>
      </div>
    </form>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition",
        active ? "border-transparent bg-fg text-bg" : "border-line text-muted hover:border-faint hover:text-fg",
      )}
    >
      {children}
    </button>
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
