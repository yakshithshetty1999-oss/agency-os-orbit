import { createFileRoute } from "@tanstack/react-router";
import { AgencyAIHome } from "@/components/agency-assistant/AgencyPages";
export const Route = createFileRoute("/assistant/")({
  head: () => ({ meta: [{ title: "AI Home · Agency OS" }, { name: "description", content: "Your personal AI assistant for running and growing a marketing agency." }, { property: "og:title", content: "AI Home · Agency OS" }, { property: "og:description", content: "Your personal AI assistant for running and growing a marketing agency." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AgencyAIHome,
});
