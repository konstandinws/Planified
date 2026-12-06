import type { Metadata } from "next";
import { CalendarPage } from "@/components/planner/calendar-page";

export const metadata: Metadata = { title: "Calendrier · Planified" };

export default function Calendar() {
  return <CalendarPage />;
}
