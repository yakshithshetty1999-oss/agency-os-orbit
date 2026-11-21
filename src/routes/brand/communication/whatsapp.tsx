import { createFileRoute } from "@tanstack/react-router";
import { ExternalCommsPage } from "@/components/brand/CollaborationPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/communication/whatsapp")({
  head: () => brandSeo("WhatsApp", "Business messaging connection requirements."),
  component: () => <ExternalCommsPage channel="WhatsApp" />,
});
