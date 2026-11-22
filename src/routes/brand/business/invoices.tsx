import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { RecordPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/business/invoices")({
  validateSearch: brandDrilldownSearch,
  head: () => brandSeo("Invoices", "Agency invoices, tax descriptions and PDF downloads."),
  component: () => <RecordPage collection="invoices" />,
});
