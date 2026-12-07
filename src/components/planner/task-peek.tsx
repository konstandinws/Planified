"use client";

import { MessageSquare } from "lucide-react";
import { useEffect, type PointerEvent as ReactPointerEvent } from "react";
import { placeBeside } from "@/components/ui/place";
import { useClock } from "@/hooks/use-clock";
import { commentDate } from "@/lib/tasks";
import { formatClock, formatDuration, formatRelativeDay } from "@/lib/time";
import { usePlanner } from "@/store/planner-store";
import { useUI } from "@/store/ui-store";

const WIDTH = 300;

let timer: ReturnType<typeof setTimeout> | undefined;

/** Mouse over a task block: after a short pause, show its project, description and last comment. */
export function peekTask(el: HTMLElement, eventId: string) {
  clearTimeout(timer);
  const delay = useUI.getState().taskPeek ? 0 : 300;
  timer = setTimeout(() => useUI.getState().setTaskPeek({ eventId, ...placeBeside(el, WIDTH) }), delay);
}

export function unpeekTask() {
  clearTimeout(timer);
  if (useUI.getState().taskPeek) useUI.getState().setTaskPeek(null);
}

/** Props for a task block: preview on mouse hover, never while a button is held (dragging). */
export function taskPeekProps(eventId: string) {
  return {
    onPointerEnter: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse" && e.buttons === 0) peekTask(e.currentTarget, eventId);
    },
    onPointerLeave: unpeekTask,
  };
}

/** Read-only card next to the hovered block; clicking the block still opens the editor. */
export function TaskPeek() {
  const peek = useUI((s) => s.taskPeek);
  const event = usePlanner((s) => (peek ? s.events.find((e) => e.id === peek.eventId) : undefined));
  const task = usePlanner((s) => (event?.taskId ? s.tasks.find((t) => t.id === event.taskId) : undefined));
  const project = usePlanner((s) => (task?.projectId ? s.projects.find((p) => p.id === task.projectId) : undefined));
  const { today } = useClock();
  const open = Boolean(peek);

  useEffect(() => {
    if (!open) return;
    window.addEventListener("scroll", unpeekTask, true);
    window.addEventListener("pointerdown", unpeekTask, true);
    window.addEventListener("keydown", unpeekTask);
    return () => {
      window.removeEventListener("scroll", unpeekTask, true);
      window.removeEventListener("pointerdown", unpeekTask, true);
      window.removeEventListener("keydown", unpeekTask);
    };
  }, [open]);

  if (!peek || !event || !task) return null;

  const lastComment = task.comments?.at(-1);
  const commentCount = task.comments?.length ?? 0;

  return (
    <div
      role="tooltip"
      data-color={event.color}
      className="animate-fade pointer-events-none fixed z-50 rounded-xl border border-line bg-surface p-3.5 shadow-pop"
      style={{ left: peek.left, top: peek.top, bottom: peek.bottom, width: WIDTH }}
    >
      <div className="flex min-w-0 items-center gap-1.5 text-[11.5px] text-muted">
        <span className="ev-dot size-2 shrink-0 rounded-full" />
        <span className="truncate">{project?.title ?? "À faire"}</span>
      </div>
      <div className="mt-1 text-[14px] leading-snug font-semibold">{event.title}</div>
      <div className="mt-0.5 text-xs text-faint">
        {formatRelativeDay(event.date, today)} · {formatClock(event.start)} – {formatClock(event.end)} ·{" "}
        {formatDuration(event.end - event.start)}
      </div>

      <div className="mt-3 border-t border-line pt-2.5">
        <div className="mb-1 text-[11px] font-medium tracking-wide text-faint uppercase">Description</div>
        {task.notes ? (
          <p className="line-clamp-[10] text-[13px] leading-relaxed whitespace-pre-line text-fg">{task.notes}</p>
        ) : (
          <p className="text-[12.5px] text-faint">Pas de description. Clique sur le bloc puis « Ouvrir la tâche » pour en ajouter une.</p>
        )}
        {event.notes && (
          <>
            <div className="mt-2.5 mb-1 text-[11px] font-medium tracking-wide text-faint uppercase">Notes de la séance</div>
            <p className="line-clamp-4 text-[13px] leading-relaxed whitespace-pre-line text-fg">{event.notes}</p>
          </>
        )}
      </div>

      {lastComment && (
        <div className="mt-2.5 border-t border-line pt-2.5 text-[12.5px]">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] text-faint">
            <MessageSquare className="size-3" />
            {commentCount > 1 ? `${commentCount} commentaires · dernier` : "1 commentaire"} ·{" "}
            {commentDate(lastComment.createdAt, today)}
          </div>
          <p className="line-clamp-3 leading-relaxed whitespace-pre-line text-muted">{lastComment.text}</p>
        </div>
      )}
    </div>
  );
}
