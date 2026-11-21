import { createFileRoute } from "@tanstack/react-router";
import { ExternalCommsPage } from "@/components/brand/CollaborationPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/communication/email")({
  head: () => brandSeo("Email", "Authorised email collaboration and disconnected state."),
  component: ExternalCommsPage,
});
