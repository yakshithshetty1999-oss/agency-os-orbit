import { createFileRoute } from "@tanstack/react-router";
import { AgencyLoginPage } from "@/components/auth/CrmLoginPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/agency-login")({
  head: () => seo("CRM OS Sign In", "Sign in securely to your authorised Agency OS workspace."),
  component: AgencyLoginPage,
});
