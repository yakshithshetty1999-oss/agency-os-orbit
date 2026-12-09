import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { TeamTasksPage } from "@/components/team/TeamTasksPage";
export const Route = createFileRoute("/team-tasks")({
  validateSearch: z.object({
    task: z.string().optional(),
    scope: z.string().optional(),
    view: z.string().optional(),
    client: z.string().optional(),
    project: z.string().optional(),
    member: z.string().optional(),
    department: z.string().optional(),
    q: z.string().optional(),
    mode: z.enum(["board", "list", "my-tasks"]).optional(),
  }),
  head: () => ({ meta: [{ title: "Team Tasks · Agency OS" }, { name: "description", content: "Team task board with reviews, checklists, files, comments and history." }, { property: "og:title", content: "Team Tasks · Agency OS" }, { property: "og:description", content: "Team task board with reviews, checklists, files, comments and history." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: TeamTasksPage,
});
