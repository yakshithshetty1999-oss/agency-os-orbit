import { createFileRoute } from "@tanstack/react-router";
import { HistoryPage } from "@/components/assistant/AssistantPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai-assistant/history")({
  head: () => brandSeo("Assistant History", "Audit log of assistant answers and confirmed actions."),
  component: HistoryPage,
});
