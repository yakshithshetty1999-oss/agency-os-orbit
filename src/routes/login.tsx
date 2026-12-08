import { createFileRoute } from "@tanstack/react-router";
import { CrmLoginPage } from "@/components/auth/CrmLoginPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/login")({
  head: () => seo("OR-E Sign In", "Sign in securely to your authorised OR-E Agency OS and Brand OS workspaces."),
  component: CrmLoginPage,
});
