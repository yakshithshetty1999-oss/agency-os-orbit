import { createFileRoute } from "@tanstack/react-router";
import { RecommendationsPage } from "@/components/brand/IntelligencePages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/ai/recommendations")({
  head: () =>
    brandSeo("Recommendations", "Review evidence, priorities and suggested marketing experiments."),
  component: RecommendationsPage,
});
