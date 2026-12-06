import { create } from "zustand";
import type {
  ColorKey,
  DateKey,
  EventDraft,
  IconKey,
  Project,
  Routine,
  TaskListId,
  Template,
} from "@/lib/types";

export type EditorState =
  | { mode: "create"; draft: EventDraft }
  | { mode: "edit"; id: string }
  | null;

export type TemplateEditorState = { mode: "create" } | { mode: "edit"; template: Template } | null;
export type ProjectEditorState = { mode: "create" } | { mode: "edit"; project: Project } | null;
export type RoutineEditorState =
  | { mode: "create"; preset?: Partial<Omit<Routine, "id" | "createdAt">> }
  | { mode: "edit"; routine: Routine }
  | null;

/** Floating checklist for one routine on one day, next to the element that opened it. */
export interface RoutinePopoverState {
  routineId: string;
  date: DateKey;
  /** Session event, when the routine was placed on the calendar. */
  eventId?: string;
  /** Viewport position computed when opened (fixed positioning). */
  left: number;
  top?: number;
  bottom?: number;
  /** Opened by click/tap: stays until dismissed. Hover popovers close on leave. */
  pinned: boolean;
}

/** Something dragged from the sidebar onto the calendar: an activity or a task. */
export interface DragItem {
  title: string;
  color: ColorKey;
  icon?: IconKey;
  duration: number;
  templateId?: string;
  taskId?: string;
  routineId?: string;
}

export type CalendarPanel = "activities" | "tasks" | "routines";

export interface Toast {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
}

interface UIState {
  /** null until the first client render, then follows "today" unless the user navigates. */
  selectedDate: DateKey | null;
  editor: EditorState;
  templateEditor: TemplateEditorState;
  /** Task id open in the task editor. */
  taskEditor: string | null;
  projectEditor: ProjectEditorState;
  routineEditor: RoutineEditorState;
  routinePopover: RoutinePopoverState | null;
  taskList: TaskListId;
  /** Item being dragged onto the calendar (HTML5 DnD can't read data during dragover). */
  dragItem: DragItem | null;
  /** Which list the calendar sidebar shows. */
  calendarPanel: CalendarPanel;
  /** Event or task to briefly highlight and scroll to after it was created. */
  flashId: string | null;
  toast: Toast | null;
  sidebarOpen: boolean;

  setSelectedDate: (d: DateKey) => void;
  openDraft: (draft: EventDraft) => void;
  openEvent: (id: string) => void;
  closeEditor: () => void;
  setTemplateEditor: (s: TemplateEditorState) => void;
  setTaskEditor: (id: string | null) => void;
  setProjectEditor: (s: ProjectEditorState) => void;
  setRoutineEditor: (s: RoutineEditorState) => void;
  setRoutinePopover: (s: RoutinePopoverState | null) => void;
  setTaskList: (list: TaskListId) => void;
  setDragItem: (item: DragItem | null) => void;
  setCalendarPanel: (panel: CalendarPanel) => void;
  flash: (id: string) => void;
  showToast: (message: string, action?: Toast["action"]) => void;
  /** Toast with an "Annuler" action. */
  showUndo: (message: string, undo: () => void) => void;
  dismissToast: () => void;
  setSidebarOpen: (open: boolean) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;
let flashTimer: ReturnType<typeof setTimeout> | undefined;

export const useUI = create<UIState>()((set, get) => ({
  selectedDate: null,
  editor: null,
  templateEditor: null,
  taskEditor: null,
  projectEditor: null,
  routineEditor: null,
  routinePopover: null,
  taskList: "inbox",
  dragItem: null,
  calendarPanel: "activities",
  flashId: null,
  toast: null,
  sidebarOpen: false,

  setSelectedDate: (selectedDate) => set({ selectedDate }),
  openDraft: (draft) => set({ editor: { mode: "create", draft } }),
  openEvent: (id) => set({ editor: { mode: "edit", id } }),
  closeEditor: () => set({ editor: null }),
  setTemplateEditor: (templateEditor) => set({ templateEditor }),
  setTaskEditor: (taskEditor) => set({ taskEditor }),
  setProjectEditor: (projectEditor) => set({ projectEditor }),
  setRoutineEditor: (routineEditor) => set({ routineEditor, routinePopover: null }),
  setRoutinePopover: (routinePopover) => set({ routinePopover }),
  setTaskList: (taskList) => set({ taskList }),
  setDragItem: (dragItem) => set({ dragItem }),
  setCalendarPanel: (calendarPanel) => set({ calendarPanel }),
  flash: (id) => {
    clearTimeout(flashTimer);
    set({ flashId: id });
    flashTimer = setTimeout(() => set({ flashId: null }), 1600);
  },
  showToast: (message, action) => {
    clearTimeout(toastTimer);
    set({ toast: { id: Date.now(), message, action } });
    toastTimer = setTimeout(() => set({ toast: null }), 4500);
  },
  showUndo: (message, undo) => get().showToast(message, { label: "Annuler", run: undo }),
  dismissToast: () => {
    clearTimeout(toastTimer);
    set({ toast: null });
  },
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
}));

/** True while any modal is open (global shortcuts stay quiet). */
export const isModalOpen = () => {
  const s = useUI.getState();
  return Boolean(s.editor || s.templateEditor || s.taskEditor || s.projectEditor || s.routineEditor);
};
