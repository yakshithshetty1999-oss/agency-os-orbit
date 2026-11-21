import { createFileRoute } from "@tanstack/react-router";
import { IntegrationsPage } from "@/components/brand/SettingsPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/settings/integrations")({
  head: () => brandSeo("Integrations", "Authorised marketing account connection requirements."),
  component: IntegrationsPage,
});
