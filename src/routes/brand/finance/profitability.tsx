import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { BrandFinanceProfitability } from "@/components/brand/FinanceProfitabilityPage";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/finance/profitability")({
  validateSearch: z.object({
    brandId: z.string().optional(),
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Profitability",
      "Brand-level profitability analysis with revenue, expenses, and margin analysis.",
    ),
  component: BrandFinanceProfitability,
});