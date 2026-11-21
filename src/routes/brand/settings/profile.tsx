import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/brand/SettingsPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/settings/profile")({
  head: () => brandSeo("Brand Profile", "Workspace identity and Cloud-saved personal profiles."),
  component: ProfilePage,
});
