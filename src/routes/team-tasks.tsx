import { createFileRoute } from "@tanstack/react-router";
import { TeamTasksPage } from "@/components/team/TeamTasksPage";
export const Route = createFileRoute("/team-tasks")({
  head: () => ({ meta: [{ title: "Team Tasks · Agency OS" }, { name: "description", content: "Team task board with reviews, checklists, files, comments and history." }, { property: "og:title", content: "Team Tasks · Agency OS" }, { property: "og:description", content: "Team task board with reviews, checklists, files, comments and history." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: TeamTasksPage,
});
