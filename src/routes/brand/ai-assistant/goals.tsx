import { createFileRoute } from "@tanstack/react-router";
import { GoalsPage } from "@/components/assistant/AssistantPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai-assistant/goals")({
  head: () => brandSeo("Goals & Milestones", "Track business goals with assistant insights."),
  component: GoalsPage,
});
