import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { RecordPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/documents")({
  validateSearch: brandDrilldownSearch,
  head: () => brandSeo("Shared Documents", "Shared brand documents and agency files in Brand OS."),
  component: () => <RecordPage collection="documents" />,
});
