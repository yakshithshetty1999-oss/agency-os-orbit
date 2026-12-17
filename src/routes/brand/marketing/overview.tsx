import { createFileRoute } from "@tanstack/react-router";
import { BrandMarketingOverview } from "@/components/brandMarketing/BrandMarketingOverview";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/marketing/overview")({
  validateSearch: {
    query: String,
    status: String,
    view: String,
  },
  head: () =>
    brandSeo(
      "Marketing Overview",
      "Marketing strategy, plans, campaigns, and performance for this brand.",
    ),
  component: BrandMarketingOverview,
});