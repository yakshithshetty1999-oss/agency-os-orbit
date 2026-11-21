import { createFileRoute } from "@tanstack/react-router";
import { AgencyHistoryPage } from "@/components/agency-assistant/AgencyPages";
export const Route = createFileRoute("/assistant/history")({
  head: () => ({ meta: [{ title: "Assistant History · Agency OS" }, { name: "description", content: "Audit log of assistant answers and actions." }, { property: "og:title", content: "Assistant History · Agency OS" }, { property: "og:description", content: "Audit log of assistant answers and actions." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AgencyHistoryPage,
});
