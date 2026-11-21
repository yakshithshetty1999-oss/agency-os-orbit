import { createFileRoute } from "@tanstack/react-router";
import { IntelligencePage } from "@/components/assistant/AssistantPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai-assistant/intelligence")({
  head: () => brandSeo("Performance Intelligence", "KPI explanations, campaign analysis and reports from the assistant."),
  component: IntelligencePage,
});
