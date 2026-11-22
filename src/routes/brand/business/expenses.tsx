import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { RecordPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/business/expenses")({
  validateSearch: brandDrilldownSearch,
  head: () => brandSeo("Expenses", "Brand marketing expenditure and other marketing costs."),
  component: () => <RecordPage collection="expenses" />,
});
