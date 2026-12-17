import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { FinanceOverviewPage } from "@/components/brand/FinanceOverviewPage";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/finance/overview")({
  validateSearch: z.object({
    brandId: z.string().optional(),
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
  }),
  head: () =>
    brandSeo(
      "Financial Overview",
      "Organization and brand-level financial KPIs, trends and summaries.",
    ),
  component: FinanceOverviewPage,
});