import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { RecordPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/business/payments")({
  validateSearch: brandDrilldownSearch,
  head: () => brandSeo("Payments", "Marketing payment records and transaction references."),
  component: () => <RecordPage collection="payments" />,
});
