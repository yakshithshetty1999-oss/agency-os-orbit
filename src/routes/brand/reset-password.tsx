import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/components/brand/AuthPages";
import { brandSeo } from "@/lib/brand/nav";
export const Route = createFileRoute("/brand/reset-password")({
  head: () => brandSeo("Reset Brand Password", "Set a new password using a secure recovery link."),
  component: ResetPasswordPage,
});
