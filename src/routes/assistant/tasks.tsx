import { createFileRoute } from "@tanstack/react-router";
import { AgencyTasksPage } from "@/components/agency-assistant/AgencyPages";
export const Route = createFileRoute("/assistant/tasks")({
  head: () => ({ meta: [{ title: "Tasks & Workflows · Agency OS" }, { name: "description", content: "Team tasks, workload and AI-created work." }, { property: "og:title", content: "Tasks & Workflows · Agency OS" }, { property: "og:description", content: "Team tasks, workload and AI-created work." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AgencyTasksPage,
});
