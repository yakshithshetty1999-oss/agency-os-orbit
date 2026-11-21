import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/brand/SettingsPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/settings/")({
  head: () => brandSeo("Workspace Settings", "Brand OS identity and workspace settings."),
  component: ProfilePage,
});
