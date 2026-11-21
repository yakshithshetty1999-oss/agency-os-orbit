import { createFileRoute } from "@tanstack/react-router";
import { ClientCommsPage } from "@/components/agency-assistant/AgencyPages";
export const Route = createFileRoute("/assistant/communication")({
  head: () => ({ meta: [{ title: "Client Communication · Agency OS" }, { name: "description", content: "AI-drafted client updates, approvals and follow-ups." }, { property: "og:title", content: "Client Communication · Agency OS" }, { property: "og:description", content: "AI-drafted client updates, approvals and follow-ups." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ClientCommsPage,
});
