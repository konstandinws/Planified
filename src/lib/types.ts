// Shared domain types. Framework-agnostic: reusable as-is in a React Native app.

export type ColorKey =
  | "indigo"
  | "sky"
  | "emerald"
  | "amber"
  | "rose"
  | "violet"
  | "orange"
  | "slate";

export type IconKey =
  | "dumbbell"
  | "book"
  | "briefcase"
  | "coffee"
  | "check"
  | "users"
  | "heart"
  | "code"
  | "music"
  | "utensils"
  | "brain"
  | "target"
  | "phone"
  | "pen";

/** "YYYY-MM-DD" in the user's local time zone. */
export type DateKey = string;

export interface PlanEvent {
  id: string;
  title: string;
  date: DateKey;
  /** Minutes since midnight. */
  start: number;
  /** Minutes since midnight, exclusive. Always > start, <= 1440. */
  end: number;
  color: ColorKey;
  icon?: IconKey;
  notes?: string;
  done: boolean;
  templateId?: string;
  /** Task this event schedules; completing one completes the other. */
  taskId?: string;
  /** Routine session: its done state and steps live in the routine's log for this date. */
  routineId?: string;
}

/** A reusable activity ("Sport", "Étudier"…) you can drop on the calendar. */
export interface Template {
  id: string;
  title: string;
  color: ColorKey;
  icon: IconKey;
  /** Default duration in minutes. */
  duration: number;
}

export interface Project {
  id: string;
  title: string;
  color: ColorKey;
  icon: IconKey;
  notes?: string;
  createdAt: number;
}

/** A dated remark on a task: progress, a blocker, a link found along the way. */
export interface TaskComment {
  id: string;
  text: string;
  createdAt: number;
}

/** A to-do. Without projectId it lives in the inbox ("À faire"); with one it's a project's sub-task. */
export interface Task {
  id: string;
  title: string;
  done: boolean;
  projectId?: string;
  due?: DateKey;
  /** Description, shown under the task on the calendar. */
  notes?: string;
  /** Oldest first. */
  comments?: TaskComment[];
  createdAt: number;
  completedAt?: number;
}

export interface RoutineStep {
  id: string;
  title: string;
}

/** Weekdays use date-fns numbering: 0 = dimanche … 6 = samedi. */
export type Frequency =
  | { type: "daily" }
  | { type: "days"; days: number[] }
  | { type: "weekly"; min: number; max: number };

/** Something done again and again, with no end: "LeetCode tous les jours", "Muscu 3–5×/semaine". */
export interface Routine {
  id: string;
  title: string;
  color: ColorKey;
  icon: IconKey;
  steps: RoutineStep[];
  frequency: Frequency;
  /** Fixed start time: daily / fixed-day routines then show on the calendar by themselves. */
  time?: number;
  /** Minutes. */
  duration: number;
  notes?: string;
  /** First day the routine applies. */
  start: DateKey;
  createdAt: number;
}

/** Progress of one routine on one day. */
export interface RoutineLog {
  checked: string[];
  done: boolean;
}

/** A list of tasks: inbox, today, or one project's sub-tasks. */
export type TaskListId = "inbox" | "today" | `project:${string}`;

/** The lists of the Tasks section (projects have their own section). */
export type TasksView = "inbox" | "today";

export type ViewMode = "day" | "week";

/** An event being created that is not in the store yet. */
export type EventDraft = Omit<PlanEvent, "id" | "done"> & { done?: boolean };
