import { createFileRoute } from "@tanstack/react-router";
import { AssistantPage } from "@/components/brand/IntelligencePages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/assistant")({
  head: () => brandSeo("Brand Intelligence", "Legacy Brand Portal assistant in Brand OS."),
  component: AssistantPage,
});
