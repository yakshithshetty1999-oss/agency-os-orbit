import { createFileRoute } from "@tanstack/react-router";
import { AccessRequestsPage } from "@/components/app/AccessRequestsPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/access-requests")({
  head: () => seo("OR-E Waitlist Request", "Review OR-E waitlist applications and approve access."),
  component: AccessRequestsPage,
});
