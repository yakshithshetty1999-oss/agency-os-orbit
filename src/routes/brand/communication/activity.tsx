import { createFileRoute } from "@tanstack/react-router";
import { ActivityPage } from "@/components/brand/CollaborationPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/communication/activity")({
  head: () =>
    brandSeo("Activity Timeline", "Brand workspace audit trail and collaboration history."),
  component: ActivityPage,
});
