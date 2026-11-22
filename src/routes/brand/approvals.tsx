import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { RecordPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/approvals")({
  validateSearch: brandDrilldownSearch,
  head: () => brandSeo("Approvals", "Approve or request changes and record every decision."),
  component: () => <RecordPage collection="approvals" />,
});
