import { create } from "zustand";
import type { DateKey, EventDraft, Template } from "@/lib/types";

export type EditorState =
  | { mode: "create"; draft: EventDraft }
  | { mode: "edit"; id: string }
  | null;

export type TemplateEditorState = { mode: "create" } | { mode: "edit"; template: Template } | null;

export interface Toast {
  id: number;
  message: string;
  undo?: () => void;
}

interface UIState {
  /** null until the first client render, then follows "today" unless the user navigates. */
  selectedDate: DateKey | null;
  editor: EditorState;
  templateEditor: TemplateEditorState;
  /** Template currently dragged from the sidebar (HTML5 DnD can't read data during dragover). */
  draggedTemplate: Template | null;
  /** Event to briefly highlight and scroll to after it was created. */
  flashId: string | null;
  toast: Toast | null;
  sidebarOpen: boolean;

  setSelectedDate: (d: DateKey) => void;
  openDraft: (draft: EventDraft) => void;
  openEvent: (id: string) => void;
  closeEditor: () => void;
  setTemplateEditor: (s: TemplateEditorState) => void;
  setDraggedTemplate: (t: Template | null) => void;
  flash: (id: string) => void;
  showToast: (message: string, undo?: () => void) => void;
  dismissToast: () => void;
  setSidebarOpen: (open: boolean) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;
let flashTimer: ReturnType<typeof setTimeout> | undefined;

export const useUI = create<UIState>()((set) => ({
  selectedDate: null,
  editor: null,
  templateEditor: null,
  draggedTemplate: null,
  flashId: null,
  toast: null,
  sidebarOpen: false,

  setSelectedDate: (selectedDate) => set({ selectedDate }),
  openDraft: (draft) => set({ editor: { mode: "create", draft } }),
  openEvent: (id) => set({ editor: { mode: "edit", id } }),
  closeEditor: () => set({ editor: null }),
  setTemplateEditor: (templateEditor) => set({ templateEditor }),
  setDraggedTemplate: (draggedTemplate) => set({ draggedTemplate }),
  flash: (id) => {
    clearTimeout(flashTimer);
    set({ flashId: id });
    flashTimer = setTimeout(() => set({ flashId: null }), 1600);
  },
  showToast: (message, undo) => {
    clearTimeout(toastTimer);
    set({ toast: { id: Date.now(), message, undo } });
    toastTimer = setTimeout(() => set({ toast: null }), 4500);
  },
  dismissToast: () => {
    clearTimeout(toastTimer);
    set({ toast: null });
  },
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
}));
