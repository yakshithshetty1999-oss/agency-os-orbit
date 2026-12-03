import { createFileRoute } from "@tanstack/react-router";
import { CrmLoginPage } from "@/components/auth/CrmLoginPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/agency-login")({
  head: () => seo("CRM OS Sign In", "Sign in to Agency OS or explore isolated Orbit Demo Agency accounts."),
  component: CrmLoginPage,
});
