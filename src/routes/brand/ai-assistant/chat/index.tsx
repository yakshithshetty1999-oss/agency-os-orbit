import { createFileRoute } from "@tanstack/react-router";
import { ChatIndexPage } from "@/components/assistant/AssistantChat";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai-assistant/chat/")({
  head: () => brandSeo("AI Chat", "Chat with your personal Brand OS assistant."),
  component: ChatIndexPage,
});
