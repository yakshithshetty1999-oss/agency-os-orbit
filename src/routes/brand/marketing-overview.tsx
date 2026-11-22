import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { PerformancePage } from "@/components/brand/AnalyticsPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/marketing-overview")({
  validateSearch: brandDrilldownSearch,
  head: () =>
    brandSeo("Marketing Overview", "Marketing channel performance and sample attribution."),
  component: () => <PerformancePage overview />,
});
