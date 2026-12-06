"use client";

import clsx from "clsx";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { ColorPicker, IconButton, IconPicker, Modal, Segmented } from "@/components/ui/primitives";
import { useClock } from "@/hooks/use-clock";
import { WEEKDAYS } from "@/lib/routines";
import { clamp, formatClock, formatDuration, MINUTES_IN_DAY, parseClock, SNAP } from "@/lib/time";
import type { Frequency, Routine, RoutineStep } from "@/lib/types";
import { uid, usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { deleteRoutine } from "./routine-actions";

const DURATIONS = [15, 30, 45, 60, 75, 90, 120];

type Form = Omit<Routine, "id" | "createdAt" | "start">;

const DEFAULTS: Form = {
  title: "",
  color: "violet",
  icon: "target",
  steps: [],
  frequency: { type: "daily" },
  duration: 60,
  notes: "",
};

export function RoutineEditor() {
  const state = useUI((s) => s.routineEditor);
  const close = () => useUI.getState().setRoutineEditor(null);
  const key = state?.mode === "edit" ? state.routine.id : `new-${state?.preset?.title ?? ""}`;
  return (
    <Modal open={Boolean(state)} onClose={close} label="Routine">
      {state && (
        <RoutineForm
          key={key}
          initial={state.mode === "edit" ? state.routine : undefined}
          preset={state.mode === "create" ? state.preset : undefined}
          onClose={close}
        />
      )}
    </Modal>
  );
}

function RoutineForm({
  initial,
  preset,
  onClose,
}: {
  initial?: Routine;
  preset?: Partial<Form>;
  onClose: () => void;
}) {
  const { today } = useClock();
  const [form, setForm] = useState<Form>(() => ({ ...DEFAULTS, ...preset, ...initial }));
  const [newStep, setNewStep] = useState("");
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
  const f = form.frequency;
  const fixedTimeAllowed = f.type !== "weekly";

  const setFrequencyType = (type: Frequency["type"]) => {
    if (type === f.type) return;
    if (type === "daily") set({ frequency: { type } });
    if (type === "days") set({ frequency: { type, days: [1, 3, 5] } });
    if (type === "weekly") set({ frequency: { type, min: 3, max: 5 }, time: undefined });
  };

  const setSteps = (steps: RoutineStep[]) => set({ steps });
  const addStep = () => {
    const title = newStep.trim();
    if (!title) return;
    setSteps([...form.steps, { id: uid(), title }]);
    setNewStep("");
  };

  const valid = form.title.trim() && (f.type !== "days" || f.days.length > 0);

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const data: Form = {
      ...form,
      title: form.title.trim(),
      notes: form.notes?.trim() || undefined,
      steps: form.steps.map((s) => ({ ...s, title: s.title.trim() })).filter((s) => s.title),
      time: fixedTimeAllowed ? form.time : undefined,
    };
    const store = usePlanner.getState();
    if (initial) store.updateRoutine(initial.id, data);
    else store.addRoutine({ ...data, start: today });
    onClose();
  };

  return (
    <form onSubmit={save} data-color={form.color}>
      <div className="flex items-center justify-between px-5 pt-5">
        <h2 className="text-[15px] font-semibold">{initial ? "Modifier la routine" : "Nouvelle routine"}</h2>
        <IconButton label="Fermer" onClick={onClose} className="-mr-2">
          <X className="size-4" />
        </IconButton>
      </div>

      <div className="space-y-5 px-5 py-4">
        <input
          autoFocus
          value={form.title}
          onChange={(e) => set({ title: e.target.value })}
          placeholder="Ex. Musculation, LeetCode, Lecture…"
          className="input h-10 w-full text-sm"
        />

        <Field label="Étapes">
          <ul className="space-y-1">
            {form.steps.map((step, i) => (
              <li key={step.id} className="group flex items-center gap-2">
                <span className="w-4 shrink-0 text-right font-mono text-[11px] text-faint tabular-nums">{i + 1}</span>
                <input
                  value={step.title}
                  onChange={(e) =>
                    setSteps(form.steps.map((s) => (s.id === step.id ? { ...s, title: e.target.value } : s)))
                  }
                  className="input h-8 min-w-0 flex-1"
                />
                <IconButton
                  label="Retirer l'étape"
                  onClick={() => setSteps(form.steps.filter((s) => s.id !== step.id))}
                  className="size-7 shrink-0"
                >
                  <X className="size-3.5" />
                </IconButton>
              </li>
            ))}
          </ul>
          <div className="mt-1 flex items-center gap-2">
            <Plus className="size-4 shrink-0 text-accent" />
            <input
              value={newStep}
              onChange={(e) => setNewStep(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addStep();
                }
              }}
              onBlur={addStep}
              placeholder="Ajouter une étape, Entrée pour valider"
              className="h-8 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-faint"
            />
          </div>
        </Field>

        <Field label="Fréquence">
          <Segmented<Frequency["type"]>
            stretch
            value={f.type}
            onChange={setFrequencyType}
            options={[
              { value: "daily", label: "Tous les jours" },
              { value: "days", label: "Certains jours" },
              { value: "weekly", label: "Par semaine" },
            ]}
          />
          {f.type === "days" && (
            <div className="mt-2.5 grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map((w) => {
                const on = f.days.includes(w.day);
                return (
                  <button
                    key={w.day}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      set({
                        frequency: {
                          type: "days",
                          days: on ? f.days.filter((d) => d !== w.day) : [...f.days, w.day],
                        },
                      })
                    }
                    className={clsx(
                      "h-8 rounded-lg text-xs font-medium transition",
                      on ? "ev-dot text-white" : "border border-line text-muted hover:border-faint hover:text-fg",
                    )}
                  >
                    {w.label}
                  </button>
                );
              })}
            </div>
          )}
          {f.type === "weekly" && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[13px] text-muted">
              Entre
              <Stepper
                value={f.min}
                onChange={(min) => set({ frequency: { ...f, min, max: Math.max(min, f.max) } })}
              />
              et
              <Stepper
                value={f.max}
                onChange={(max) => set({ frequency: { ...f, max, min: Math.min(max, f.min) } })}
              />
              fois par semaine
            </div>
          )}
          <p className="mt-2 text-xs leading-relaxed text-faint">
            {f.type === "weekly"
              ? "Pas de jours fixes : coche-la les jours où tu la fais, ou place une séance depuis le calendrier."
              : "Elle revient chaque jour prévu, sans fin."}
          </p>
        </Field>

        {fixedTimeAllowed && (
          <Field label="Horaire">
            <div className="flex flex-wrap items-center gap-2">
              <Segmented<"free" | "fixed">
                value={form.time === undefined ? "free" : "fixed"}
                onChange={(v) => set({ time: v === "fixed" ? (form.time ?? 18 * 60) : undefined })}
                options={[
                  { value: "free", label: "Quand je veux" },
                  { value: "fixed", label: "Heure fixe" },
                ]}
              />
              {form.time !== undefined && (
                <input
                  type="time"
                  step={SNAP * 60}
                  value={formatClock(Math.min(form.time, MINUTES_IN_DAY - 1))}
                  onChange={(e) => {
                    const t = parseClock(e.target.value);
                    if (t !== null) set({ time: clamp(t, 0, MINUTES_IN_DAY - SNAP) });
                  }}
                  className="input font-mono tabular-nums"
                />
              )}
            </div>
            <p className="mt-2 text-xs text-faint">
              {form.time === undefined
                ? "Affichée en haut du calendrier les jours prévus."
                : "Placée automatiquement dans le calendrier les jours prévus."}
            </p>
          </Field>
        )}

        <Field label="Durée">
          <div className="flex flex-wrap gap-1.5">
            {DURATIONS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => set({ duration: d })}
                className={clsx(
                  "rounded-md border px-2.5 py-1 font-mono text-xs tabular-nums transition",
                  form.duration === d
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
        <Field label="Icône">
          <IconPicker value={form.icon} color={form.color} onChange={(icon) => set({ icon })} />
        </Field>
      </div>

      <div className="flex items-center gap-2 border-t border-line px-5 py-3">
        {initial && (
          <IconButton
            label="Supprimer la routine"
            onClick={() => {
              deleteRoutine(initial);
              onClose();
            }}
            className="hover:!text-now"
          >
            <Trash2 className="size-4" />
          </IconButton>
        )}
        <div className="ml-auto flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-muted transition hover:bg-subtle hover:text-fg"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={!valid}
            className="rounded-lg bg-fg px-3 py-1.5 text-[13px] font-medium text-bg transition hover:opacity-90 disabled:opacity-40"
          >
            {initial ? "Enregistrer" : "Créer la routine"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Stepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <span className="inline-flex items-center rounded-lg border border-line">
      <button
        type="button"
        aria-label="Moins"
        onClick={() => onChange(Math.max(1, value - 1))}
        className="flex size-7 items-center justify-center text-muted transition hover:text-fg"
      >
        <Minus className="size-3" />
      </button>
      <span className="w-5 text-center font-mono text-[13px] text-fg tabular-nums">{value}</span>
      <button
        type="button"
        aria-label="Plus"
        onClick={() => onChange(Math.min(7, value + 1))}
        className="flex size-7 items-center justify-center text-muted transition hover:text-fg"
      >
        <Plus className="size-3" />
      </button>
    </span>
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
