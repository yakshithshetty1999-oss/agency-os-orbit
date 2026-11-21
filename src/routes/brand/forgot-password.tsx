import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/brand/AuthPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/forgot-password")({
  head: () => brandSeo("Forgot Password", "Request a secure Brand OS password-reset link."),
  component: () => <AuthPage mode="forgot" />,
});
