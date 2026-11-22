import { createFileRoute } from "@tanstack/react-router";
import { AllLogsPage } from "@/components/team/AllLogsPage";
const t = "All Logs · Agency OS", d = "Audit trail of what every team member viewed, clicked and changed.";
export const Route = createFileRoute("/logs")({
  head: () => ({ meta: [{ title: t }, { name: "description", content: d }, { property: "og:title", content: t }, { property: "og:description", content: d }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AllLogsPage,
});
