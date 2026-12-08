import { createFileRoute } from "@tanstack/react-router";
import { AccountSetupPage } from "@/components/waitlist/AccountSetupPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/account-setup")({
  head: () => seo("Request Access to OR-E", "Request access to OR-E and join the waitlist."),
  component: AccountSetupPage,
});
