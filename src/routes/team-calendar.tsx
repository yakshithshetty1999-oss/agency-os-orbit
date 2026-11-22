import { createFileRoute } from "@tanstack/react-router";
import { TeamCalendarPage } from "@/components/team/TeamCalendarPage";
export const Route = createFileRoute("/team-calendar")({
  head: () => ({ meta: [{ title: "Team Calendar · Agency OS" }, { name: "description", content: "Deadlines, milestones, meetings, leave and availability for your team." }, { property: "og:title", content: "Team Calendar · Agency OS" }, { property: "og:description", content: "Deadlines, milestones, meetings, leave and availability for your team." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: TeamCalendarPage,
});
