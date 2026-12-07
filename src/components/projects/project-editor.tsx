"use client";

import { Trash2, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { ColorPicker, IconButton, IconPicker, Modal } from "@/components/ui/primitives";
import type { Project } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { openProject, PROJECTS_HREF, projectHref } from "./project-nav";

export function ProjectEditor() {
  const state = useUI((s) => s.projectEditor);
  const close = () => useUI.getState().setProjectEditor(null);
  return (
    <Modal open={Boolean(state)} onClose={close} label="Projet">
      {state && (
        <ProjectForm
          key={state.mode === "edit" ? state.project.id : "new"}
          initial={state.mode === "edit" ? state.project : undefined}
          onClose={close}
        />
      )}
    </Modal>
  );
}

function ProjectForm({ initial, onClose }: { initial?: Project; onClose: () => void }) {
  const [form, setForm] = useState<Omit<Project, "id" | "createdAt">>(
    initial
      ? { title: initial.title, color: initial.color, icon: initial.icon, notes: initial.notes ?? "" }
      : { title: "", color: "violet", icon: "target", notes: "" },
  );
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const router = useRouter();
  const onProjects = usePathname().startsWith(PROJECTS_HREF);

  const save = (e: FormEvent) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) return;
    const data = { ...form, title, notes: form.notes?.trim() || undefined };
    const store = usePlanner.getState();
    if (initial) {
      store.updateProject(initial.id, data);
    } else {
      const project = store.addProject(data);
      if (onProjects) openProject(project.id);
      else router.push(projectHref(project.id));
    }
    onClose();
  };

  const remove = () => {
    if (!initial) return;
    const { removeProject, restoreProject } = usePlanner.getState();
    const snapshot = removeProject(initial.id);
    if (useUI.getState().openProjectId === initial.id) openProject(null);
    if (snapshot) {
      const n = snapshot.tasks.length;
      useUI
        .getState()
        .showUndo(
          `Projet supprimé${n ? ` avec ${n} sous-tâche${n > 1 ? "s" : ""}` : ""}`,
          () => restoreProject(snapshot),
        );
    }
    onClose();
  };

  return (
    <form onSubmit={save} data-color={form.color}>
      <div className="flex items-center justify-between px-5 pt-5">
        <h2 className="text-[15px] font-semibold">{initial ? "Modifier le projet" : "Nouveau projet"}</h2>
        <IconButton label="Fermer" onClick={onClose} className="-mr-2">
          <X className="size-4" />
        </IconButton>
      </div>

      <div className="space-y-4 px-5 py-4">
        <input
          autoFocus
          value={form.title}
          onChange={(e) => set({ title: e.target.value })}
          placeholder="Ex. Mémoire de fin d'année, Déménagement, Site perso…"
          className="input h-10 w-full text-sm"
        />
        <textarea
          value={form.notes}
          onChange={(e) => set({ notes: e.target.value })}
          placeholder="Objectif, contexte, échéance… (optionnel)"
          rows={3}
          className="input w-full resize-none py-2 leading-relaxed"
        />
        <Field label="Couleur">
          <ColorPicker value={form.color} onChange={(color) => set({ color })} />
        </Field>
        <Field label="Icône">
          <IconPicker value={form.icon} color={form.color} onChange={(icon) => set({ icon })} />
        </Field>
      </div>

      <div className="flex items-center gap-2 border-t border-line px-5 py-3">
        {initial && (
          <IconButton label="Supprimer le projet" onClick={remove} className="hover:!text-now">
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
            {initial ? "Enregistrer" : "Créer le projet"}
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
