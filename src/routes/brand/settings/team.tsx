import { createFileRoute } from "@tanstack/react-router";
import { TeamPage } from "@/components/brand/SettingsPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/settings/team")({
  head: () =>
    brandSeo("Team & Permissions", "Brand team invitations and permission-aware demo roles."),
  component: TeamPage,
});
