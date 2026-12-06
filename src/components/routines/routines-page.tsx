"use client";

import { PanelLeft, Plus, Repeat } from "lucide-react";
import { IconButton } from "@/components/ui/primitives";
import { useClock } from "@/hooks/use-clock";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";
import { ROUTINE_PRESETS } from "./routine-actions";
import { RoutineCard } from "./routine-card";

export function RoutinesPage() {
  const { today, nowMinutes } = useClock();
  const routines = usePlanner((s) => s.routines);
  const create = () => useUI.getState().setRoutineEditor({ mode: "create" });

  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-5">
        <IconButton
          label="Menu"
          onClick={() => useUI.getState().setSidebarOpen(true)}
          className="-ml-1 lg:hidden"
        >
          <PanelLeft className="size-4" />
        </IconButton>
        <h1 className="text-[15px] font-semibold tracking-tight">Routines</h1>
        <button
          type="button"
          onClick={create}
          className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg bg-fg px-3 text-[13px] font-medium text-bg transition hover:opacity-90"
        >
          <Plus className="size-3.5" strokeWidth={2.5} />
          Routine
        </button>
      </header>

      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
          <p className="mb-6 max-w-xl text-[13px] leading-relaxed text-muted">
            Ce que tu fais encore et encore, sans date de fin. Coche les étapes chaque jour ; celles à
            heure fixe apparaissent toutes seules dans le calendrier.
          </p>

          {routines.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line px-6 py-10 text-center">
              <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-subtle text-muted">
                <Repeat className="size-5" />
              </span>
              <p className="mt-4 text-[14px] font-medium">Aucune routine pour l&apos;instant</p>
              <p className="mt-1 text-[13px] text-faint">Pars d&apos;un exemple ou crée la tienne.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {ROUTINE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => useUI.getState().setRoutineEditor({ mode: "create", preset: p.make() })}
                    className="rounded-lg border border-line px-3 py-2 text-left transition hover:border-faint hover:bg-subtle/60"
                  >
                    <div className="text-[13px] font-medium">{p.label}</div>
                    <div className="text-xs text-faint">{p.hint}</div>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={create}
                  className="rounded-lg bg-fg px-3 py-2 text-[13px] font-medium text-bg transition hover:opacity-90"
                >
                  Créer une routine
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {routines.map((r) => (
                <RoutineCard key={r.id} routine={r} today={today} nowMinutes={nowMinutes} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
