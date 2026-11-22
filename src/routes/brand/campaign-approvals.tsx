import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { RecordPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/campaign-approvals")({
  validateSearch: brandDrilldownSearch,
  head: () => brandSeo("Campaign Review", "Campaign and budget approvals in Brand OS."),
  component: () => <RecordPage collection="approvals" />,
});
