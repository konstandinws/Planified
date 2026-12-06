"use client";

import clsx from "clsx";
import { CornerDownLeft, Repeat, Sparkles } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { EventIcon, Kbd } from "@/components/ui/primitives";
import { parseQuickAdd, resolveQuickAdd } from "@/lib/quick-add";
import { formatClock, formatDuration, formatRelativeDay } from "@/lib/time";
import type { DateKey } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";

export const QUICK_ADD_ID = "quick-add";

export function QuickAdd({
  today,
  nowMinutes,
  className = "px-4 pt-3 pb-3 sm:px-5",
}: {
  today: DateKey;
  nowMinutes: number;
  className?: string;
}) {
  const [text, setText] = useState("");
  const events = usePlanner((s) => s.events);
  const templates = usePlanner((s) => s.templates);
  const routines = usePlanner((s) => s.routines);

  const draft = useMemo(() => {
    if (!text.trim()) return null;
    const parsed = parseQuickAdd(text, { today, templates, routines });
    return resolveQuickAdd(parsed, { events, today, nowMinutes });
  }, [text, today, templates, routines, events, nowMinutes]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const { addEvent, removeEvent } = usePlanner.getState();
    const ev = addEvent(draft);
    const ui = useUI.getState();
    ui.setSelectedDate(draft.date);
    ui.flash(ev.id);
    ui.showUndo(
      `${draft.title} · ${formatRelativeDay(draft.date, today)} ${formatClock(draft.start)}`,
      () => removeEvent(ev.id),
    );
    setText("");
  };

  const preview = draft && (
    <span data-color={draft.color} className="flex min-w-0 items-center gap-2 text-xs">
      <span className="ev-soft ev-text inline-flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 font-medium">
        {draft.icon ? (
          <EventIcon icon={draft.icon} className="size-3 shrink-0" />
        ) : (
          <span className="ev-dot size-1.5 shrink-0 rounded-full" />
        )}
        <span className="truncate">{draft.title}</span>
        {draft.routineId && <Repeat className="size-3 shrink-0 opacity-70" aria-label="Séance de routine" />}
      </span>
      <span className="shrink-0 text-muted">{formatRelativeDay(draft.date, today)}</span>
      <span className="shrink-0 font-mono text-muted tabular-nums">
        {formatClock(draft.start)}–{formatClock(draft.end)}
      </span>
      <span className="hidden shrink-0 text-faint md:inline">{formatDuration(draft.end - draft.start)}</span>
    </span>
  );

  return (
    <form onSubmit={submit} className={className}>
      <label
        className={clsx(
          "flex h-11 items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 shadow-[0_1px_2px_oklch(0_0_0/0.04)] transition",
          "focus-within:border-[color-mix(in_oklab,var(--accent)_45%,var(--line))] focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--accent)_12%,transparent)]",
        )}
      >
        <Sparkles className="size-4 shrink-0 text-accent" />
        <input
          id={QUICK_ADD_ID}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setText("");
              e.currentTarget.blur();
            }
          }}
          autoComplete="off"
          spellCheck={false}
          placeholder="Ajouter… « Sport demain 18h », « Réviser maths 14h-16h », « Lecture 30min »"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
        />
        {draft ? (
          <span className="hidden min-w-0 items-center gap-2 sm:flex">
            {preview}
            <Kbd>
              <CornerDownLeft className="size-3" />
            </Kbd>
          </span>
        ) : (
          <Kbd className="hidden sm:inline-flex">/</Kbd>
        )}
      </label>
      {draft && <div className="mt-2 flex sm:hidden">{preview}</div>}
    </form>
  );
}
