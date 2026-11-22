import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { RecordPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/marketing/reports")({
  validateSearch: brandDrilldownSearch,
  head: () =>
    brandSeo("Marketing Reports", "Evidence-based marketing reports, comments and PDF downloads."),
  component: () => <RecordPage collection="reports" />,
});
