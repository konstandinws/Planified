"use client";

import { pushViewUrl, useViewUrl } from "@/components/shell/view-url";
import { useUI } from "@/store/ui-store";

export const PROJECTS_HREF = "/projets";

/** URL of a project ("/projets?id=…"), or of all projects. */
export const projectHref = (id: string | null) =>
  PROJECTS_HREF + (id ? `?id=${encodeURIComponent(id)}` : "");

const searchOf = (id: string | null) => projectHref(id).slice(PROJECTS_HREF.length);
const apply = (search: string) => useUI.getState().setOpenProjectId(new URLSearchParams(search).get("id"));
const currentSearch = () => searchOf(useUI.getState().openProjectId);

/** Opens a project (null = all projects) in the Projects section, with its own history entry. */
export function openProject(id: string | null) {
  if (useUI.getState().openProjectId === id) return;
  useUI.getState().setOpenProjectId(id);
  pushViewUrl(PROJECTS_HREF, searchOf(id));
}

/** "/projets?id=…" ↔ the project on screen. */
export const useProjectUrl = () => useViewUrl(PROJECTS_HREF, apply, currentSearch);
