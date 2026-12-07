"use client";

import { pushViewUrl, useViewUrl } from "@/components/shell/view-url";
import type { TasksView } from "@/lib/types";
import { useUI } from "@/store/ui-store";

export const TASKS_HREF = "/taches";

const searchOf = (view: TasksView) => (view === "today" ? "?liste=aujourdhui" : "");
const viewOf = (search: string): TasksView =>
  new URLSearchParams(search).get("liste") === "aujourdhui" ? "today" : "inbox";

const apply = (search: string) => useUI.getState().setTaskList(viewOf(search));
const currentSearch = () => searchOf(useUI.getState().taskList);

/** Shows "À faire" or "Aujourd'hui", with its own history entry. */
export function openTaskList(view: TasksView) {
  if (useUI.getState().taskList === view) return;
  useUI.getState().setTaskList(view);
  pushViewUrl(TASKS_HREF, searchOf(view));
}

/** "/taches?liste=aujourdhui" ↔ the list on screen. */
export const useTaskListUrl = () => useViewUrl(TASKS_HREF, apply, currentSearch);
