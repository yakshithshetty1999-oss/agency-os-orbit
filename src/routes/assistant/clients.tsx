import { createFileRoute } from "@tanstack/react-router";
import { ClientIntelPage } from "@/components/agency-assistant/AgencyPages";
export const Route = createFileRoute("/assistant/clients")({
  head: () => ({ meta: [{ title: "Client Intelligence · Agency OS" }, { name: "description", content: "Client profiles, context and agency business intelligence." }, { property: "og:title", content: "Client Intelligence · Agency OS" }, { property: "og:description", content: "Client profiles, context and agency business intelligence." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ClientIntelPage,
});
