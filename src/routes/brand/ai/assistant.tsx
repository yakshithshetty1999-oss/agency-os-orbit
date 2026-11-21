import { createFileRoute } from "@tanstack/react-router";
import { AssistantPage } from "@/components/brand/IntelligencePages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai/assistant")({
  head: () =>
    brandSeo(
      "AI Brand Assistant",
      "Evidence-based demo analysis with approval-controlled recommendations.",
    ),
  component: AssistantPage,
});
