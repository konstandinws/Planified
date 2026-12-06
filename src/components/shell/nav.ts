import { CalendarDays, ListChecks, Repeat, type LucideIcon } from "lucide-react";

export type Section = "calendar" | "tasks" | "routines";

export const SECTIONS: { id: Section; href: string; label: string; icon: LucideIcon; key: string }[] = [
  { id: "calendar", href: "/", label: "Calendrier", icon: CalendarDays, key: "1" },
  { id: "tasks", href: "/taches", label: "Tâches", icon: ListChecks, key: "2" },
  { id: "routines", href: "/routines", label: "Routines", icon: Repeat, key: "3" },
];

export const sectionOf = (pathname: string): Section =>
  pathname.startsWith("/taches") ? "tasks" : pathname.startsWith("/routines") ? "routines" : "calendar";
