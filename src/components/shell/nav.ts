import { CalendarDays, FolderKanban, LayoutDashboard, ListChecks, Repeat, type LucideIcon } from "lucide-react";

export type Section = "dashboard" | "calendar" | "tasks" | "projects" | "routines";

export const SECTIONS: { id: Section; href: string; label: string; icon: LucideIcon; key: string }[] = [
  { id: "dashboard", href: "/", label: "Accueil", icon: LayoutDashboard, key: "1" },
  { id: "calendar", href: "/calendrier", label: "Calendrier", icon: CalendarDays, key: "2" },
  { id: "tasks", href: "/taches", label: "Tâches", icon: ListChecks, key: "3" },
  { id: "projects", href: "/projets", label: "Projets", icon: FolderKanban, key: "4" },
  { id: "routines", href: "/routines", label: "Routines", icon: Repeat, key: "5" },
];

export const CALENDAR_HREF = "/calendrier";

export function sectionOf(pathname: string): Section {
  if (pathname.startsWith(CALENDAR_HREF)) return "calendar";
  if (pathname.startsWith("/taches")) return "tasks";
  if (pathname.startsWith("/projets")) return "projects";
  if (pathname.startsWith("/routines")) return "routines";
  return "dashboard";
}
