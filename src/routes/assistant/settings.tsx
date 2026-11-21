import { createFileRoute } from "@tanstack/react-router";
import { AgencyAISettingsPage } from "@/components/agency-assistant/AgencyPages";
export const Route = createFileRoute("/assistant/settings")({
  head: () => ({ meta: [{ title: "Assistant Settings · Agency OS" }, { name: "description", content: "Access preview, modes, memory, notifications and AI plans." }, { property: "og:title", content: "Assistant Settings · Agency OS" }, { property: "og:description", content: "Access preview, modes, memory, notifications and AI plans." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AgencyAISettingsPage,
});
