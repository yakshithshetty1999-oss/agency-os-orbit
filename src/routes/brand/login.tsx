import { createFileRoute } from "@tanstack/react-router";
import { CrmLoginPage } from "@/components/auth/CrmLoginPage";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/login")({
  head: () => brandSeo("CRM OS Sign In", "Sign in securely to your authorised Brand OS workspace."),
  component: CrmLoginPage,
});
