import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { logKey } from "@/lib/routines";
import type {
  DateKey,
  EventDraft,
  PlanEvent,
  Project,
  Routine,
  RoutineLog,
  Task,
  TaskComment,
  Template,
  ViewMode,
} from "@/lib/types";

/** Works over plain http too (e.g. testing on a phone over LAN), unlike crypto.randomUUID. */
export const uid = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

export const DEFAULT_TEMPLATES: Template[] = [
  { id: "tpl-sport", title: "Sport", color: "emerald", icon: "dumbbell", duration: 60 },
  { id: "tpl-study", title: "Étudier", color: "indigo", icon: "book", duration: 90 },
  { id: "tpl-focus", title: "Focus", color: "violet", icon: "brain", duration: 120 },
  { id: "tpl-task", title: "Finir une tâche", color: "amber", icon: "check", duration: 45 },
  { id: "tpl-meeting", title: "Rendez-vous", color: "sky", icon: "users", duration: 60 },
  { id: "tpl-meal", title: "Repas", color: "rose", icon: "utensils", duration: 45 },
  { id: "tpl-break", title: "Pause", color: "orange", icon: "coffee", duration: 15 },
];

export interface RoutineSnapshot {
  routine: Routine;
  logs: Record<string, RoutineLog>;
  eventIds: string[];
}

export interface ProjectSnapshot {
  project: Project;
  tasks: Task[];
}

interface PlannerState {
  events: PlanEvent[];
  templates: Template[];
  dayNotes: Record<DateKey, string>;
  view: ViewMode;
  tasks: Task[];
  projects: Project[];
  routines: Routine[];
  /** Keyed by logKey(routineId, date). */
  routineLogs: Record<string, RoutineLog>;

  addEvent: (draft: EventDraft) => PlanEvent;
  updateEvent: (id: string, patch: Partial<Omit<PlanEvent, "id">>) => void;
  removeEvent: (id: string) => void;
  restoreEvent: (event: PlanEvent) => void;
  toggleDone: (id: string) => void;

  addTemplate: (t: Omit<Template, "id">) => void;
  updateTemplate: (id: string, patch: Partial<Omit<Template, "id">>) => void;
  removeTemplate: (id: string) => void;

  addTask: (t: Pick<Task, "title"> & Partial<Pick<Task, "projectId" | "due" | "notes">>) => Task;
  updateTask: (id: string, patch: Partial<Omit<Task, "id" | "createdAt">>) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
  restoreTask: (task: Task) => void;
  addTaskComment: (taskId: string, text: string) => void;
  removeTaskComment: (taskId: string, commentId: string) => void;
  restoreTaskComment: (taskId: string, comment: TaskComment) => void;

  addProject: (p: Omit<Project, "id" | "createdAt">) => Project;
  updateProject: (id: string, patch: Partial<Omit<Project, "id" | "createdAt">>) => void;
  /** Deletes the project and its tasks; returns what's needed to undo. */
  removeProject: (id: string) => ProjectSnapshot | null;
  restoreProject: (snapshot: ProjectSnapshot) => void;

  addRoutine: (r: Omit<Routine, "id" | "createdAt">) => Routine;
  updateRoutine: (id: string, patch: Partial<Omit<Routine, "id" | "createdAt">>) => void;
  /** Deletes the routine and its history; its sessions stay as plain events. */
  removeRoutine: (id: string) => RoutineSnapshot | null;
  restoreRoutine: (snapshot: RoutineSnapshot) => void;
  toggleRoutineStep: (routineId: string, date: DateKey, stepId: string) => void;
  /** Done checks every step; undone clears them. */
  setRoutineDone: (routineId: string, date: DateKey, done: boolean) => void;

  setDayNote: (date: DateKey, text: string) => void;
  setView: (view: ViewMode) => void;
}

const withDone = (task: Task, done: boolean): Task =>
  task.done === done ? task : { ...task, done, completedAt: done ? Date.now() : undefined };

/** Keeps a task and the events scheduling it in the same done state. */
function syncDone(
  s: Pick<PlannerState, "events" | "tasks">,
  taskId: string | undefined,
  done: boolean,
): Pick<PlannerState, "events" | "tasks"> {
  if (!taskId) return s;
  return {
    tasks: s.tasks.map((t) => (t.id === taskId ? withDone(t, done) : t)),
    events: s.events.map((e) => (e.taskId === taskId && e.done !== done ? { ...e, done } : e)),
  };
}

function editComments(tasks: Task[], taskId: string, edit: (c: TaskComment[]) => TaskComment[]): Task[] {
  return tasks.map((t) => {
    if (t.id !== taskId) return t;
    const comments = edit(t.comments ?? []);
    return { ...t, comments: comments.length ? comments : undefined };
  });
}

type LogState = Pick<PlannerState, "routines" | "routineLogs" | "events">;

/** Writes a routine's log for a day and mirrors `done` on that day's session events. */
function writeLog(s: LogState, routineId: string, date: DateKey, log: RoutineLog): Partial<PlannerState> {
  const routineLogs = { ...s.routineLogs };
  const key = logKey(routineId, date);
  if (log.done || log.checked.length) routineLogs[key] = log;
  else delete routineLogs[key];
  return {
    routineLogs,
    events: s.events.map((e) =>
      e.routineId === routineId && e.date === date && e.done !== log.done ? { ...e, done: log.done } : e,
    ),
  };
}

function routineDone(s: LogState, routineId: string, date: DateKey, done: boolean) {
  const routine = s.routines.find((r) => r.id === routineId);
  const checked = done && routine ? routine.steps.map((st) => st.id) : [];
  return writeLog(s, routineId, date, { checked, done });
}

export const usePlanner = create<PlannerState>()(
  persist(
    (set, get) => ({
      events: [],
      templates: DEFAULT_TEMPLATES,
      dayNotes: {},
      view: "day",
      tasks: [],
      projects: [],
      routines: [],
      routineLogs: {},

      // --- Events ---------------------------------------------------------------
      addEvent: (draft) => {
        const event: PlanEvent = { ...draft, id: uid(), done: draft.done ?? false };
        set((s) => ({ events: [...s.events, event] }));
        return event;
      },
      updateEvent: (id, patch) =>
        set((s) => {
          const events = s.events.map((e) => (e.id === id ? { ...e, ...patch } : e));
          const event = events.find((e) => e.id === id);
          if (patch.done === undefined || !event) return { events };
          if (event.routineId) return routineDone({ ...s, events }, event.routineId, event.date, patch.done);
          return syncDone({ events, tasks: s.tasks }, event.taskId, patch.done);
        }),
      removeEvent: (id) => set((s) => ({ events: s.events.filter((e) => e.id !== id) })),
      restoreEvent: (event) =>
        set((s) => ({ events: [...s.events.filter((e) => e.id !== event.id), event] })),
      toggleDone: (id) => {
        const event = get().events.find((e) => e.id === id);
        if (event) get().updateEvent(id, { done: !event.done });
      },

      // --- Templates ------------------------------------------------------------
      addTemplate: (t) => set((s) => ({ templates: [...s.templates, { ...t, id: uid() }] })),
      updateTemplate: (id, patch) =>
        set((s) => ({ templates: s.templates.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
      removeTemplate: (id) => set((s) => ({ templates: s.templates.filter((t) => t.id !== id) })),

      // --- Tasks ----------------------------------------------------------------
      addTask: (t) => {
        const task: Task = { ...t, id: uid(), done: false, createdAt: Date.now() };
        set((s) => ({ tasks: [...s.tasks, task] }));
        return task;
      },
      updateTask: (id, patch) =>
        set((s) => {
          const { done, ...rest } = patch;
          const tasks = s.tasks.map((t) => {
            if (t.id !== id) return t;
            const next = { ...t, ...rest };
            return done === undefined ? next : withDone(next, done);
          });
          return patch.done !== undefined ? syncDone({ events: s.events, tasks }, id, patch.done) : { tasks };
        }),
      toggleTask: (id) => {
        const task = get().tasks.find((t) => t.id === id);
        if (task) get().updateTask(id, { done: !task.done });
      },
      removeTask: (id) =>
        set((s) => ({
          tasks: s.tasks.filter((t) => t.id !== id),
          // Keep scheduled events, just unlink them.
          events: s.events.map((e) => (e.taskId === id ? { ...e, taskId: undefined } : e)),
        })),
      restoreTask: (task) =>
        set((s) => ({ tasks: [...s.tasks.filter((t) => t.id !== task.id), task] })),
      addTaskComment: (taskId, text) =>
        set((s) => ({
          tasks: editComments(s.tasks, taskId, (c) => [...c, { id: uid(), text, createdAt: Date.now() }]),
        })),
      removeTaskComment: (taskId, commentId) =>
        set((s) => ({ tasks: editComments(s.tasks, taskId, (c) => c.filter((x) => x.id !== commentId)) })),
      restoreTaskComment: (taskId, comment) =>
        set((s) => ({
          tasks: editComments(s.tasks, taskId, (c) =>
            [...c.filter((x) => x.id !== comment.id), comment].sort((a, b) => a.createdAt - b.createdAt),
          ),
        })),

      // --- Projects -------------------------------------------------------------
      addProject: (p) => {
        const project: Project = { ...p, id: uid(), createdAt: Date.now() };
        set((s) => ({ projects: [...s.projects, project] }));
        return project;
      },
      updateProject: (id, patch) =>
        set((s) => ({ projects: s.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      removeProject: (id) => {
        const { projects, tasks } = get();
        const project = projects.find((p) => p.id === id);
        if (!project) return null;
        const owned = tasks.filter((t) => t.projectId === id);
        const ownedIds = new Set(owned.map((t) => t.id));
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
          tasks: s.tasks.filter((t) => t.projectId !== id),
          events: s.events.map((e) => (e.taskId && ownedIds.has(e.taskId) ? { ...e, taskId: undefined } : e)),
        }));
        return { project, tasks: owned };
      },
      restoreProject: ({ project, tasks }) =>
        set((s) => ({
          projects: [...s.projects.filter((p) => p.id !== project.id), project],
          tasks: [...s.tasks.filter((t) => t.projectId !== project.id), ...tasks],
        })),

      // --- Routines -------------------------------------------------------------
      addRoutine: (r) => {
        const routine: Routine = { ...r, id: uid(), createdAt: Date.now() };
        set((s) => ({ routines: [...s.routines, routine] }));
        return routine;
      },
      updateRoutine: (id, patch) =>
        set((s) => ({ routines: s.routines.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      removeRoutine: (id) => {
        const s = get();
        const routine = s.routines.find((r) => r.id === id);
        if (!routine) return null;
        const prefix = logKey(id, "");
        const logs = Object.fromEntries(Object.entries(s.routineLogs).filter(([k]) => k.startsWith(prefix)));
        const eventIds = s.events.filter((e) => e.routineId === id).map((e) => e.id);
        set({
          routines: s.routines.filter((r) => r.id !== id),
          routineLogs: Object.fromEntries(Object.entries(s.routineLogs).filter(([k]) => !k.startsWith(prefix))),
          events: s.events.map((e) => (e.routineId === id ? { ...e, routineId: undefined } : e)),
        });
        return { routine, logs, eventIds };
      },
      restoreRoutine: ({ routine, logs, eventIds }) =>
        set((s) => ({
          routines: [...s.routines.filter((r) => r.id !== routine.id), routine],
          routineLogs: { ...s.routineLogs, ...logs },
          events: s.events.map((e) => (eventIds.includes(e.id) ? { ...e, routineId: routine.id } : e)),
        })),
      toggleRoutineStep: (routineId, date, stepId) =>
        set((s) => {
          const routine = s.routines.find((r) => r.id === routineId);
          if (!routine) return {};
          const prev = s.routineLogs[logKey(routineId, date)]?.checked ?? [];
          const toggled = prev.includes(stepId) ? prev.filter((c) => c !== stepId) : [...prev, stepId];
          const checked = toggled.filter((c) => routine.steps.some((st) => st.id === c));
          return writeLog(s, routineId, date, { checked, done: checked.length === routine.steps.length });
        }),
      setRoutineDone: (routineId, date, done) => set((s) => routineDone(s, routineId, date, done)),

      // --- Misc -----------------------------------------------------------------
      setDayNote: (date, text) =>
        set((s) => {
          const dayNotes = { ...s.dayNotes };
          if (text.trim()) dayNotes[date] = text;
          else delete dayNotes[date];
          return { dayNotes };
        }),
      setView: (view) => set({ view }),
    }),
    {
      name: "planified-v1",
      version: 1,
      // Swap for AsyncStorage when porting to React Native.
      storage: createJSONStorage(() => localStorage),
      // New keys (tasks, projects, routines…) fall back to their initial value for existing saves.
      partialize: ({ events, templates, dayNotes, view, tasks, projects, routines, routineLogs }) => ({
        events,
        templates,
        dayNotes,
        view,
        tasks,
        projects,
        routines,
        routineLogs,
      }),
    },
  ),
);
