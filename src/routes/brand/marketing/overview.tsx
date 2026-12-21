import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { BrandMarketingOverview } from "@/components/brandMarketing/BrandMarketingOverview";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/marketing/overview")({
  validateSearch: z.object({
    query: z.string().optional(),
    status: z.string().optional(),
    view: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Marketing Overview",
      "Marketing strategy, plans, campaigns, and performance for this brand.",
    ),
  component: BrandMarketingOverview,
});