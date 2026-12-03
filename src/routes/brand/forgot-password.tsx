import { createFileRoute } from "@tanstack/react-router";
import { CrmLoginPage } from "@/components/auth/CrmLoginPage";
import { brandSeo } from "@/lib/brand/nav";

export const Route = createFileRoute("/brand/forgot-password")({
  head: () => brandSeo("Forgot Password", "Request a secure CRM OS password-reset link."),
  component: () => <CrmLoginPage mode="forgot" />,
});
