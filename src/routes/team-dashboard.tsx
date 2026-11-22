import { createFileRoute } from "@tanstack/react-router";
import { TeamDashboardPage } from "@/components/team/TeamDashboardPage";
export const Route = createFileRoute("/team-dashboard")({
  head: () => ({ meta: [{ title: "Team Dashboard · Agency OS" }, { name: "description", content: "Team capacity, workload, overdue work, approvals and delivery status." }, { property: "og:title", content: "Team Dashboard · Agency OS" }, { property: "og:description", content: "Team capacity, workload, overdue work, approvals and delivery status." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: TeamDashboardPage,
});
