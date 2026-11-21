import { createFileRoute } from "@tanstack/react-router";
import { PerformancePage } from "@/components/brand/AnalyticsPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/campaigns")({
  head: () => brandSeo("Campaign Performance", "Brand Portal campaign metrics in Brand OS."),
  component: () => <PerformancePage campaignOnly />,
});
