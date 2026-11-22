import { createFileRoute } from "@tanstack/react-router";
import { AssistantPage } from "@/components/brand/IntelligencePages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/assistant")({
  head: () => brandSeo("Brand Intelligence", "AI marketing intelligence and brand insights in Brand OS."),
  component: AssistantPage,
});
