import { createFileRoute } from "@tanstack/react-router";
import { PerformancePage } from "@/components/brand/AnalyticsPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/marketing/performance")({
  head: () =>
    brandSeo(
      "Performance Dashboard",
      "Sample marketing KPIs, channel analytics and conversion funnel.",
    ),
  component: PerformancePage,
});
