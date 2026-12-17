import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { BrandFinanceBudgets } from "@/components/brand/FinanceBudgetsPage";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/finance/budgets")({
  validateSearch: z.object({
    query: z.string().optional(),
    status: z.string().optional(),
    level: z.string().optional(),
    period: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Budgets",
      "Create and manage budgets at organization, brand, plan, campaign, and agency levels.",
    ),
  component: BrandFinanceBudgets,
});