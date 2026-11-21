import { createFileRoute } from "@tanstack/react-router";
import { AgenciesPage } from "@/components/brand/AgencyPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/agencies/")({
  head: () =>
    brandSeo("Connected Agencies", "Manage agency invitations and brand-controlled sharing."),
  component: AgenciesPage,
});
