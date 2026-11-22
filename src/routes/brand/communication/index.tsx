import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { MessagesPage } from "@/components/brand/CollaborationPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/communication/")({
  validateSearch: brandDrilldownSearch,
  head: () => brandSeo("Communication Hub", "Brand conversations and agency collaboration."),
  component: MessagesPage,
});
