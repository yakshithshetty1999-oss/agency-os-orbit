import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { RecordPage } from "@/components/brand/RecordPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/communication/documents")({
  validateSearch: brandDrilldownSearch,
  head: () => brandSeo("Documents", "Brand documents, shared agreements and file upload previews."),
  component: () => <RecordPage collection="documents" />,
});
