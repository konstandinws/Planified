"use client";

import clsx from "clsx";
import { Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ColorPicker, IconButton, IconPicker, Modal } from "@/components/ui/primitives";
import { formatDuration } from "@/lib/time";
import type { Template } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";

const DURATIONS = [15, 30, 45, 60, 90, 120, 180];

export function TemplateEditor() {
  const state = useUI((s) => s.templateEditor);
  const close = () => useUI.getState().setTemplateEditor(null);
  return (
    <Modal open={Boolean(state)} onClose={close} label="Activité">
      {state && (
        <TemplateForm
          key={state.mode === "edit" ? state.template.id : "new"}
          initial={state.mode === "edit" ? state.template : undefined}
          onClose={close}
        />
      )}
    </Modal>
  );
}

function TemplateForm({ initial, onClose }: { initial?: Template; onClose: () => void }) {
  const { addTemplate, updateTemplate, removeTemplate } = usePlanner.getState();
  const [form, setForm] = useState<Omit<Template, "id">>(
    initial ?? { title: "", color: "emerald", icon: "target", duration: 60 },
  );
  const set = (patch: Partial<Omit<Template, "id">>) => setForm((f) => ({ ...f, ...patch }));

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const data = { ...form, title: form.title.trim() };
    if (initial) updateTemplate(initial.id, data);
    else addTemplate(data);
    onClose();
  };

  return (
    <form onSubmit={save} data-color={form.color}>
      <div className="flex items-center justify-between px-5 pt-5">
        <h2 className="text-[15px] font-semibold">{initial ? "Modifier l'activité" : "Nouvelle activité"}</h2>
        <IconButton label="Fermer" onClick={onClose} className="-mr-2">
          <X className="size-4" />
        </IconButton>
      </div>

      <div className="space-y-4 px-5 py-4">
        <input
          autoFocus
          value={form.title}
          onChange={(e) => set({ title: e.target.value })}
          placeholder="Ex. Course à pied, Lire, Coder…"
          className="input h-10 w-full text-sm"
        />

        <div>
          <Label>Durée par défaut</Label>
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
        </div>

        <div>
          <Label>Couleur</Label>
          <ColorPicker value={form.color} onChange={(color) => set({ color })} />
        </div>

        <div>
          <Label>Icône</Label>
          <IconPicker value={form.icon} color={form.color} onChange={(icon) => set({ icon })} />
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-line px-5 py-3">
        {initial && (
          <IconButton
            label="Supprimer l'activité"
            onClick={() => {
              removeTemplate(initial.id);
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
            disabled={!form.title.trim()}
            className="rounded-lg bg-fg px-3 py-1.5 text-[13px] font-medium text-bg transition hover:opacity-90 disabled:opacity-40"
          >
            {initial ? "Enregistrer" : "Ajouter"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Label({ children }: { children: string }) {
  return <div className="mb-1.5 text-[11px] font-medium tracking-wide text-faint uppercase">{children}</div>;
}
