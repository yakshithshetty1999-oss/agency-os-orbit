import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { RecordPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/deliverables")({
  validateSearch: brandDrilldownSearch,
  head: () => brandSeo("Deliverables", "Track agency deliverables, due dates and review states."),
  component: () => <RecordPage collection="deliverables" />,
});
