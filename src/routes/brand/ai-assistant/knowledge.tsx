import { createFileRoute } from "@tanstack/react-router";
import { KnowledgePage } from "@/components/assistant/AssistantPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai-assistant/knowledge")({
  head: () => brandSeo("Knowledge Base", "Private brand documents the assistant uses in answers."),
  component: KnowledgePage,
});
