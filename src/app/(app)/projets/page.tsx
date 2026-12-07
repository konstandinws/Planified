import type { Metadata } from "next";
import { ProjectsPage } from "@/components/projects/projects-page";

export const metadata: Metadata = { title: "Projets · Planified" };

export default function Projects() {
  return <ProjectsPage />;
}
