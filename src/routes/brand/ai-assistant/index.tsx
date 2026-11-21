import { createFileRoute } from "@tanstack/react-router";
import { AssistantHomePage } from "@/components/assistant/AssistantPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai-assistant/")({
  head: () => brandSeo("AI Assistant", "Your personal AI marketing and business operations assistant."),
  component: AssistantHomePage,
});
