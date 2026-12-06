import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { DateKey, EventDraft, PlanEvent, Template, ViewMode } from "@/lib/types";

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

interface PlannerState {
  events: PlanEvent[];
  templates: Template[];
  dayNotes: Record<DateKey, string>;
  view: ViewMode;

  addEvent: (draft: EventDraft) => PlanEvent;
  updateEvent: (id: string, patch: Partial<Omit<PlanEvent, "id">>) => void;
  removeEvent: (id: string) => void;
  restoreEvent: (event: PlanEvent) => void;
  toggleDone: (id: string) => void;

  addTemplate: (t: Omit<Template, "id">) => void;
  updateTemplate: (id: string, patch: Partial<Omit<Template, "id">>) => void;
  removeTemplate: (id: string) => void;

  setDayNote: (date: DateKey, text: string) => void;
  setView: (view: ViewMode) => void;
}

export const usePlanner = create<PlannerState>()(
  persist(
    (set) => ({
      events: [],
      templates: DEFAULT_TEMPLATES,
      dayNotes: {},
      view: "day",

      addEvent: (draft) => {
        const event: PlanEvent = { ...draft, id: uid(), done: draft.done ?? false };
        set((s) => ({ events: [...s.events, event] }));
        return event;
      },
      updateEvent: (id, patch) =>
        set((s) => ({ events: s.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
      removeEvent: (id) => set((s) => ({ events: s.events.filter((e) => e.id !== id) })),
      restoreEvent: (event) =>
        set((s) => ({ events: [...s.events.filter((e) => e.id !== event.id), event] })),
      toggleDone: (id) =>
        set((s) => ({ events: s.events.map((e) => (e.id === id ? { ...e, done: !e.done } : e)) })),

      addTemplate: (t) => set((s) => ({ templates: [...s.templates, { ...t, id: uid() }] })),
      updateTemplate: (id, patch) =>
        set((s) => ({ templates: s.templates.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
      removeTemplate: (id) => set((s) => ({ templates: s.templates.filter((t) => t.id !== id) })),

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
      partialize: ({ events, templates, dayNotes, view }) => ({ events, templates, dayNotes, view }),
    },
  ),
);
