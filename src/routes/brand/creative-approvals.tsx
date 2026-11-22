import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { RecordPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/creative-approvals")({
  validateSearch: brandDrilldownSearch,
  head: () => brandSeo("Creative Review", "Creative review and decisions in Brand OS."),
  component: () => <RecordPage collection="approvals" />,
});
