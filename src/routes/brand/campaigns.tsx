import { createFileRoute } from "@tanstack/react-router";
import { PerformancePage } from "@/components/brand/AnalyticsPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/campaigns")({
  head: () => brandSeo("Campaign Performance", "Campaign metrics and advertising performance in Brand OS."),
  component: () => <PerformancePage campaignOnly />,
});
