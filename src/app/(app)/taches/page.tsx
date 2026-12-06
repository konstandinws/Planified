import type { Metadata } from "next";
import { TasksPage } from "@/components/tasks/tasks-page";

export const metadata: Metadata = { title: "Tâches · Planified" };

export default function Tasks() {
  return <TasksPage />;
}
