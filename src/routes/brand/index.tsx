import { createFileRoute } from "@tanstack/react-router";
import { BusinessOverview } from "@/components/brand/AnalyticsPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/")({
  head: () =>
    brandSeo(
      "Business Overview",
      "Your brand marketing, agency relationships and business outcomes.",
    ),
  component: BusinessOverview,
});
