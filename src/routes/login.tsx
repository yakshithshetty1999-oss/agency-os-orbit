import { createFileRoute } from "@tanstack/react-router";
import { CrmLoginPage } from "@/components/auth/CrmLoginPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/login")({
  head: () => seo("CRM OS Sign In", "Sign in securely to your authorised Agency OS and Brand OS workspaces."),
  component: CrmLoginPage,
});
