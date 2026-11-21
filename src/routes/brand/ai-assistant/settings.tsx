import { createFileRoute } from "@tanstack/react-router";
import { AssistantSettingsPage } from "@/components/assistant/AssistantPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai-assistant/settings")({
  head: () => brandSeo("Assistant Settings", "Modes, memory, notifications and plan access for the AI assistant."),
  component: AssistantSettingsPage,
});
