import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { BrandMarketingPlans } from "@/components/brandMarketing/BrandMarketingPlans";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/marketing/plans")({
  validateSearch: z.object({
    record: z.string().optional(),
    query: z.string().optional(),
    status: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Marketing Plans",
      "Create and manage marketing plans for this brand. Organize campaigns, set budgets, and track progress.",
    ),
  component: BrandMarketingPlans,
});