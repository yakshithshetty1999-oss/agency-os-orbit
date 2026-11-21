import { createFileRoute } from "@tanstack/react-router";
import { AgencyKnowledgePage } from "@/components/agency-assistant/AgencyPages";
export const Route = createFileRoute("/assistant/knowledge")({
  head: () => ({ meta: [{ title: "Agency Knowledge Base · Agency OS" }, { name: "description", content: "Private agency frameworks, SOPs and templates for the assistant." }, { property: "og:title", content: "Agency Knowledge Base · Agency OS" }, { property: "og:description", content: "Private agency frameworks, SOPs and templates for the assistant." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AgencyKnowledgePage,
});
