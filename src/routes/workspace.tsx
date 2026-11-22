import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/team/WorkspacePage";
export const Route = createFileRoute("/workspace")({
  head: () => ({ meta: [{ title: "My Workspace · Agency OS" }, { name: "description", content: "Your personal daily workspace: tasks, priorities, deadlines, reviews and notifications." }, { property: "og:title", content: "My Workspace · Agency OS" }, { property: "og:description", content: "Your personal daily workspace: tasks, priorities, deadlines, reviews and notifications." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: WorkspacePage,
});
