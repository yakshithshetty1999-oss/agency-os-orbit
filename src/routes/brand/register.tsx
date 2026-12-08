import { createFileRoute, redirect } from "@tanstack/react-router";
import { brandSeo } from "@/lib/brand/nav";

/** Brand OS self-registration was retired in Phase 2. Old bookmarks land on the central
 * Account Setup waitlist application instead of exposing a registration form. */
export const Route = createFileRoute("/brand/register")({
  head: () => brandSeo("Request Access", "Request access to OR-E and join the waitlist."),
  beforeLoad: () => {
    throw redirect({ to: "/account-setup" });
  },
});
