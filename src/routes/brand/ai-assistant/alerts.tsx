import { createFileRoute } from "@tanstack/react-router";
import { AlertsPage } from "@/components/assistant/AssistantPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai-assistant/alerts")({
  head: () => brandSeo("Alerts & Monitoring", "Threshold-based alerts with evidence and suggested actions."),
  component: AlertsPage,
});
