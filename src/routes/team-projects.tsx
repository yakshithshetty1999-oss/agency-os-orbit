import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { TeamProjectsPage } from "@/components/team/TeamProjectsPage";
export const Route = createFileRoute("/team-projects")({
  validateSearch: z.object({
    project: z.string().optional(),
    status: z.string().optional(),
    priority: z.string().optional(),
    startDateFrom: z.string().optional(),
    startDateTo: z.string().optional(),
  }),
  head: () => ({ meta: [{ title: "Team Projects · Agency OS" }, { name: "description", content: "Projects with owners, deadlines, milestones, tasks and discussions." }, { property: "og:title", content: "Team Projects · Agency OS" }, { property: "og:description", content: "Projects with owners, deadlines, milestones, tasks and discussions." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: TeamProjectsPage,
});
