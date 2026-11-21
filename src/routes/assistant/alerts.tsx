import { createFileRoute } from "@tanstack/react-router";
import { AgencyAlertsPage } from "@/components/agency-assistant/AgencyPages";
export const Route = createFileRoute("/assistant/alerts")({
  head: () => ({ meta: [{ title: "Alerts & Monitoring · Agency OS" }, { name: "description", content: "Client, marketing and agency alerts with thresholds." }, { property: "og:title", content: "Alerts & Monitoring · Agency OS" }, { property: "og:description", content: "Client, marketing and agency alerts with thresholds." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AgencyAlertsPage,
});
