import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { BrandFinanceRevenue } from "@/components/brand/FinanceRevenuePage";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/finance/revenue")({
  validateSearch: z.object({
    query: z.string().optional(),
    status: z.string().optional(),
    category: z.string().optional(),
    brandId: z.string().optional(),
    clientId: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Revenue",
      "Track and manage brand revenue with categories, sources, and invoice links.",
    ),
  component: BrandFinanceRevenue,
});