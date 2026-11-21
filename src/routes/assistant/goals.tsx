import { createFileRoute } from "@tanstack/react-router";
import { AgencyGoalsPage } from "@/components/agency-assistant/AgencyPages";
export const Route = createFileRoute("/assistant/goals")({
  head: () => ({ meta: [{ title: "Goals & Milestones · Agency OS" }, { name: "description", content: "Agency and client goal tracking." }, { property: "og:title", content: "Goals & Milestones · Agency OS" }, { property: "og:description", content: "Agency and client goal tracking." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AgencyGoalsPage,
});
