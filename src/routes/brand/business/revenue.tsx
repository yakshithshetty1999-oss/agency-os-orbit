import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { RevenuePage } from "@/components/brand/FinancePages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/business/revenue")({
  validateSearch: brandDrilldownSearch,
  head: () => brandSeo("Revenue", "Sample attributed revenue by campaign and channel."),
  component: RevenuePage,
});
