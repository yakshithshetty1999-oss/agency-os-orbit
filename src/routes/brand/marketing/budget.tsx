import { createFileRoute } from "@tanstack/react-router";
import { BudgetPage } from "@/components/brand/FinancePages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/marketing/budget")({
  head: () =>
    brandSeo("Marketing Budget", "Channel allocations, actual spend and marketing contribution."),
  component: BudgetPage,
});
