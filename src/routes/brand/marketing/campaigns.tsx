import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { PerformancePage } from "@/components/brand/AnalyticsPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/marketing/campaigns")({
  validateSearch: brandDrilldownSearch,
  head: () => brandSeo("Campaigns", "Search and compare sample campaign metrics."),
  component: () => <PerformancePage campaignOnly />,
});
