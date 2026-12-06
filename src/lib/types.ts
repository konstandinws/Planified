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

export type ViewMode = "day" | "week";

/** An event being created that is not in the store yet. */
export type EventDraft = Omit<PlanEvent, "id" | "done"> & { done?: boolean };
