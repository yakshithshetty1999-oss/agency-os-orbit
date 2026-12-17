import { createFileRoute } from "@tanstack/react-router";
import { BrandMarketingCampaigns } from "@/components/brandMarketing/BrandMarketingCampaigns";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/marketing/campaigns")({
  validateSearch: {
    query: String,
    status: String,
    planId: String,
    channel: String,
  },
  head: () =>
    brandSeo(
      "Campaigns",
      "Create and manage marketing campaigns. Track performance, budgets, and results.",
    ),
  component: BrandMarketingCampaigns,
});