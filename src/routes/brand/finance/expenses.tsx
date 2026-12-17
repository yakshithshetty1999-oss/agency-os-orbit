import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { BrandFinanceExpenses } from "@/components/brand/FinanceExpensesPage";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/finance/expenses")({
  validateSearch: z.object({
    query: z.string().optional(),
    status: z.string().optional(),
    category: z.string().optional(),
    brandId: z.string().optional(),
    agencyId: z.string().optional(),
    dueFrom: z.string().optional(),
    dueTo: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Expenses",
      "Track and manage brand expenses with categories, vendors, and agency links.",
    ),
  component: BrandFinanceExpenses,
});