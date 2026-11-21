import { createFileRoute } from "@tanstack/react-router";
import { SubscriptionPage } from "@/components/brand/SettingsPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/settings/subscription")({
  head: () => brandSeo("Subscription", "Configurable Brand OS demo plans and billing previews."),
  component: SubscriptionPage,
});
