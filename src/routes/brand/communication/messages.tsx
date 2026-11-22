import { brandDrilldownSearch } from "@/lib/brand/drilldown";
import { createFileRoute } from "@tanstack/react-router";
import { MessagesPage } from "@/components/brand/CollaborationPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/communication/messages")({
  validateSearch: brandDrilldownSearch,
  head: () => brandSeo("Messages", "Agency-specific conversations and local demo file metadata."),
  component: MessagesPage,
});
