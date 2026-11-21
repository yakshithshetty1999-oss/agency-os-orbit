import { createFileRoute } from "@tanstack/react-router";
import { RecommendationsPage } from "@/components/brand/IntelligencePages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/audit")({
  head: () =>
    brandSeo("Marketing Audit", "Brand audit evidence and recommended actions in Brand OS."),
  component: RecommendationsPage,
});
