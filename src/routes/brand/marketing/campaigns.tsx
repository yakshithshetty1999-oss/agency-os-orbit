import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { BrandMarketingCampaigns } from "@/components/brandMarketing/BrandMarketingCampaigns";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/marketing/campaigns")({
  validateSearch: z.object({
    record: z.string().optional(),
    query: z.string().optional(),
    status: z.string().optional(),
    planId: z.string().optional(),
    channel: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Campaigns",
      "Create and manage marketing campaigns. Track performance, budgets, and results.",
    ),
  component: BrandMarketingCampaigns,
});